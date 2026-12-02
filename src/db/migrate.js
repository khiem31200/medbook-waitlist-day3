const { pool } = require("./pool");

async function migrate() {
  await pool.query(`
    create table if not exists patients (
      id serial primary key,
      name varchar(150) not null,
      phone varchar(30) not null
    );

    create table if not exists users (
      id serial primary key,
      name varchar(150) not null,
      email varchar(150) unique not null,
      demo_password varchar(80) not null default 'demo123',
      role varchar(20) not null check (role in ('patient', 'staff')),
      patient_id integer references patients(id)
    );

    alter table users add column if not exists demo_password varchar(80) not null default 'demo123';

    create table if not exists specializations (
      id serial primary key,
      name varchar(120) unique not null
    );

    create table if not exists doctors (
      id serial primary key,
      name varchar(150) not null,
      title varchar(150) not null,
      room varchar(50) not null,
      specialization_id integer not null references specializations(id)
    );

    create table if not exists slots (
      id serial primary key,
      doctor_id integer not null references doctors(id),
      date date not null,
      start_time time not null,
      end_time time not null,
      status varchar(20) not null default 'available' check (status in ('available', 'booked'))
    );

    create table if not exists appointments (
      id serial primary key,
      patient_id integer not null references patients(id),
      slot_id integer not null references slots(id),
      status varchar(20) not null default 'booked' check (status in ('booked', 'confirmed', 'cancelled')),
      type varchar(20) not null default 'in_person' check (type in ('in_person', 'online')),
      created_at timestamptz not null default now()
    );

    create unique index if not exists one_active_appointment_per_slot
      on appointments(slot_id)
      where status in ('booked', 'confirmed');

    -- ===== Danh sách chờ (specs/001-waiting-list/data-model.md) =====
    create table if not exists waitlist_entries (
      id serial primary key,
      patient_id integer not null references patients(id),
      specialization_id integer not null references specializations(id),
      doctor_id integer references doctors(id),
      priority varchar(10) not null check (priority in ('urgent', 'high', 'normal')),
      status varchar(12) not null default 'waiting' check (status in ('waiting', 'fulfilled')),
      created_by integer not null references users(id),
      created_at timestamptz not null default now()
    );

    create index if not exists waitlist_match_idx
      on waitlist_entries(specialization_id, status, created_at);

    -- FR-002: một mục đang chờ cho mỗi (bệnh nhân, chuyên khoa, bác sĩ)
    create unique index if not exists one_waiting_entry_per_need
      on waitlist_entries(patient_id, specialization_id, coalesce(doctor_id, 0))
      where status = 'waiting';

    create table if not exists slot_offers (
      id serial primary key,
      slot_id integer not null references slots(id),
      waitlist_entry_id integer not null references waitlist_entries(id),
      patient_id integer not null references patients(id),
      status varchar(12) not null default 'pending'
        check (status in ('pending', 'accepted', 'declined', 'expired', 'withdrawn')),
      offered_at timestamptz not null default now(),
      expires_at timestamptz not null,
      responded_at timestamptz,
      appointment_id integer references appointments(id)
    );

    -- FR-008: mỗi slot tối đa một lời mời đang chờ (BR-06, AC-07.7)
    create unique index if not exists one_pending_offer_per_slot
      on slot_offers(slot_id) where status = 'pending';

    -- BR-05 / DA-08: không mời lại cùng mục chờ cho cùng slot
    create unique index if not exists one_offer_per_slot_entry
      on slot_offers(slot_id, waitlist_entry_id);

    create index if not exists slot_offers_patient_idx on slot_offers(patient_id, status);
    create index if not exists slot_offers_expiry_idx on slot_offers(expires_at) where status = 'pending';

    create table if not exists slot_release_events (
      id serial primary key,
      slot_id integer not null references slots(id),
      reason varchar(12) not null
        check (reason in ('cancel', 'reopen', 'declined', 'expired', 'withdrawn')),
      created_at timestamptz not null default now(),
      processed_at timestamptz,
      outcome varchar(16) check (outcome in ('offered', 'no_candidate', 'skipped'))
    );

    -- CR-01 / AC-02.12: thêm lý do 'withdrawn' cho DB đã tạo bảng trước đó (idempotent)
    alter table slot_release_events drop constraint if exists slot_release_events_reason_check;
    alter table slot_release_events add constraint slot_release_events_reason_check
      check (reason in ('cancel', 'reopen', 'declined', 'expired', 'withdrawn'));

    create index if not exists slot_release_pending_idx
      on slot_release_events(id) where processed_at is null;

    -- HT-GAP-15: truy vấn ứng viên và trùng giờ
    create index if not exists appointments_patient_idx on appointments(patient_id);
    create index if not exists slots_doctor_date_idx on slots(doctor_id, date);
  `);
}

if (require.main === module) {
  migrate()
    .then(() => pool.end())
    .catch((error) => {
      console.error(error);
      pool.end().finally(() => process.exit(1));
    });
}

module.exports = { migrate };
