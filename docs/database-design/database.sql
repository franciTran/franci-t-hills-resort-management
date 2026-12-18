-- MySQL 8.0.16+; schema cho database francit_hills đã tạo.
-- Chỉ chạy khi đã xác nhận đúng database đích và chưa có bảng.
CREATE DATABASE IF NOT EXISTS francit_hills CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE francit_hills;
CREATE TABLE accounts (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  email VARCHAR(254) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  display_name VARCHAR(150) NOT NULL,
  status VARCHAR(20) NOT NULL DEFAULT 'active',
  session_version INT UNSIGNED NOT NULL DEFAULT 0,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CHECK (status IN ('active','disabled'))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
CREATE TABLE roles (id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY, code VARCHAR(40) NOT NULL UNIQUE, name VARCHAR(100) NOT NULL) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
CREATE TABLE account_roles (
  account_id BIGINT UNSIGNED NOT NULL, role_id BIGINT UNSIGNED NOT NULL,
  PRIMARY KEY (account_id, role_id),
  FOREIGN KEY (account_id) REFERENCES accounts(id), FOREIGN KEY (role_id) REFERENCES roles(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
CREATE TABLE customer_profiles (
  account_id BIGINT UNSIGNED PRIMARY KEY, phone VARCHAR(30) NULL,
  date_of_birth DATE NULL, city VARCHAR(120) NULL,
  address VARCHAR(255) NULL, preferences TEXT NULL,
  FOREIGN KEY (account_id) REFERENCES accounts(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
CREATE TABLE staff_profiles (
  account_id BIGINT UNSIGNED PRIMARY KEY, job_title VARCHAR(100) NULL,
  academy_auto_schedule BOOLEAN NOT NULL DEFAULT FALSE,
  FOREIGN KEY (account_id) REFERENCES accounts(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
CREATE TABLE admin_pin_security (
  account_id BIGINT UNSIGNED PRIMARY KEY,
  pin_hash VARCHAR(255) NOT NULL,
  failed_attempts INT UNSIGNED NOT NULL DEFAULT 0,
  locked_until DATETIME NULL,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (account_id) REFERENCES staff_profiles(account_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
CREATE TABLE admin_gate_sessions (
  id CHAR(36) PRIMARY KEY,
  account_id BIGINT UNSIGNED NOT NULL,
  is_unlocked BOOLEAN NOT NULL DEFAULT FALSE,
  expires_at DATETIME NOT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (account_id) REFERENCES staff_profiles(account_id),
  INDEX ix_admin_gate_account (account_id),
  INDEX ix_admin_gate_expiry (expires_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
CREATE TABLE staff_invitations (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  account_id BIGINT UNSIGNED NOT NULL UNIQUE,
  token_hash CHAR(64) NOT NULL UNIQUE,
  expires_at DATETIME NOT NULL,
  accepted_at DATETIME NULL,
  created_by BIGINT UNSIGNED NOT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (account_id) REFERENCES staff_profiles(account_id),
  FOREIGN KEY (created_by) REFERENCES staff_profiles(account_id),
  INDEX ix_staff_invitation_expiry (expires_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
CREATE TABLE account_password_resets (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  account_id BIGINT UNSIGNED NOT NULL,
  kind VARCHAR(16) NOT NULL,
  token_hash CHAR(64) NOT NULL UNIQUE,
  expires_at DATETIME NOT NULL,
  used_at DATETIME NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (account_id) REFERENCES accounts(id),
  CHECK (kind IN ('admin','customer')),
  INDEX ix_password_reset_recent (account_id, kind, created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
CREATE TABLE room_types (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY, code VARCHAR(60) NOT NULL UNIQUE,
  name VARCHAR(150) NOT NULL, name_vi VARCHAR(150) NULL,
  description TEXT NULL, description_vi TEXT NULL, capacity SMALLINT UNSIGNED NULL,
  category VARCHAR(60) NULL, area_name VARCHAR(100) NULL,
  size_square_meters DECIMAL(8,2) NULL,
  image_url VARCHAR(500) NULL, is_active BOOLEAN NOT NULL DEFAULT TRUE,
  CHECK (capacity IS NULL OR capacity > 0)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
CREATE TABLE rooms (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY, room_type_id BIGINT UNSIGNED NOT NULL,
  room_number VARCHAR(40) NOT NULL UNIQUE, status VARCHAR(20) NOT NULL DEFAULT 'active',
  housekeeping_status VARCHAR(20) NOT NULL DEFAULT 'ready',
  housekeeping_ready_at DATETIME NULL,
  FOREIGN KEY (room_type_id) REFERENCES room_types(id),
  UNIQUE KEY uq_room_type_id (id, room_type_id),
  INDEX ix_rooms_housekeeping_ready (housekeeping_status, housekeeping_ready_at),
  CHECK (status IN ('active','maintenance','inactive')),
  CHECK (housekeeping_status IN ('ready','cleaning','inspection'))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
CREATE TABLE stay_bookings (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY, customer_id BIGINT UNSIGNED NOT NULL,
  arrival_date DATE NOT NULL, departure_date DATE NOT NULL, status VARCHAR(24) NOT NULL DEFAULT 'requested',
  notes TEXT NULL, created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (customer_id) REFERENCES customer_profiles(account_id),
  CHECK (departure_date > arrival_date),
  CHECK (status IN ('requested','confirmed','cancelled','completed'))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
CREATE TABLE stay_booking_rooms (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY, booking_id BIGINT UNSIGNED NOT NULL,
  room_type_id BIGINT UNSIGNED NOT NULL, room_id BIGINT UNSIGNED NULL,
  preferred_room_id BIGINT UNSIGNED NULL,
  guests SMALLINT UNSIGNED NOT NULL,
  checked_in_at DATETIME NULL, checked_out_at DATETIME NULL,
  checked_in_by BIGINT UNSIGNED NULL, checked_out_by BIGINT UNSIGNED NULL,
  FOREIGN KEY (booking_id) REFERENCES stay_bookings(id),
  FOREIGN KEY (room_type_id) REFERENCES room_types(id),
  FOREIGN KEY (room_id, room_type_id) REFERENCES rooms(id, room_type_id),
  CONSTRAINT fk_stay_preferred_room FOREIGN KEY (preferred_room_id, room_type_id) REFERENCES rooms(id, room_type_id),
  FOREIGN KEY (checked_in_by) REFERENCES staff_profiles(account_id),
  FOREIGN KEY (checked_out_by) REFERENCES staff_profiles(account_id),
  CHECK (guests > 0),
  CHECK (checked_out_at IS NULL OR (checked_in_at IS NOT NULL AND checked_out_at >= checked_in_at)),
  INDEX ix_stay_room_occupancy (room_id, checked_in_at, checked_out_at),
  INDEX ix_stay_preferred_room (preferred_room_id, room_type_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
CREATE TABLE golf_courses (
  id VARCHAR(60) PRIMARY KEY, name VARCHAR(150) NOT NULL, name_vi VARCHAR(150) NULL,
  category VARCHAR(100) NULL, holes TINYINT UNSIGNED NOT NULL,
  par SMALLINT UNSIGNED NULL, yardage INT UNSIGNED NULL,
  description TEXT NULL, description_vi TEXT NULL, image_url VARCHAR(500) NULL,
  is_night_golf BOOLEAN NOT NULL DEFAULT FALSE, is_active BOOLEAN NOT NULL DEFAULT TRUE,
  round_minutes SMALLINT UNSIGNED NULL,
  CHECK (holes > 0)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
CREATE TABLE tee_times (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY, course_id VARCHAR(60) NOT NULL,
  starts_at DATETIME NOT NULL, capacity TINYINT UNSIGNED NOT NULL,
  status VARCHAR(20) NOT NULL DEFAULT 'open',
  FOREIGN KEY (course_id) REFERENCES golf_courses(id),
  UNIQUE KEY uq_course_start (course_id, starts_at),
  UNIQUE KEY uq_tee_course (id, course_id),
  CHECK (capacity > 0), CHECK (status IN ('open','closed'))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
CREATE TABLE golf_bookings (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY, customer_id BIGINT UNSIGNED NOT NULL,
  course_id VARCHAR(60) NOT NULL, tee_time_id BIGINT UNSIGNED NULL,
  preferred_date DATE NOT NULL, preferred_time TIME NULL,
  player_count TINYINT UNSIGNED NOT NULL, status VARCHAR(24) NOT NULL DEFAULT 'requested',
  notes TEXT NULL, created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  assigned_staff_id BIGINT UNSIGNED NULL, assigned_shift_id BIGINT UNSIGNED NULL,
  scheduled_end_at DATETIME NULL, completed_at DATETIME NULL,
  checked_in_at DATETIME NULL, started_at DATETIME NULL, no_show_at DATETIME NULL,
  FOREIGN KEY (customer_id) REFERENCES customer_profiles(account_id),
  FOREIGN KEY (course_id) REFERENCES golf_courses(id),
  FOREIGN KEY (tee_time_id, course_id) REFERENCES tee_times(id, course_id),
  FOREIGN KEY (assigned_staff_id) REFERENCES staff_profiles(account_id),
  CHECK (player_count BETWEEN 1 AND 8),
  CHECK (status IN ('requested','confirmed','cancelled','completed','no_show'))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
CREATE TABLE golf_booking_players (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY, booking_id BIGINT UNSIGNED NOT NULL,
  player_name VARCHAR(150) NULL, customer_id BIGINT UNSIGNED NULL,
  FOREIGN KEY (booking_id) REFERENCES golf_bookings(id),
  FOREIGN KEY (customer_id) REFERENCES customer_profiles(account_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
CREATE TABLE golf_addons (
  id VARCHAR(60) PRIMARY KEY, name VARCHAR(150) NOT NULL, name_vi VARCHAR(150) NULL,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  price_amount DECIMAL(15,2) NULL, price_currency CHAR(3) NULL,
  pricing_unit VARCHAR(20) NULL,
  CHECK ((price_amount IS NULL AND price_currency IS NULL AND pricing_unit IS NULL)
    OR (price_amount >= 0 AND price_currency IS NOT NULL
      AND pricing_unit IN ('per_player','per_cart','per_set')))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
CREATE TABLE golf_booking_addons (
  booking_id BIGINT UNSIGNED NOT NULL, addon_id VARCHAR(60) NOT NULL,
  quantity SMALLINT UNSIGNED NOT NULL DEFAULT 1,
  PRIMARY KEY (booking_id, addon_id),
  FOREIGN KEY (booking_id) REFERENCES golf_bookings(id), FOREIGN KEY (addon_id) REFERENCES golf_addons(id),
  CHECK (quantity > 0)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
CREATE TABLE wellness_services (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY, name VARCHAR(150) NOT NULL UNIQUE,
  name_vi VARCHAR(150) NULL, category VARCHAR(80) NULL,
  duration_minutes SMALLINT UNSIGNED NULL, description TEXT NULL, description_vi TEXT NULL,
  icon_key VARCHAR(60) NULL, is_active BOOLEAN NOT NULL DEFAULT TRUE,
  CHECK (duration_minutes IS NULL OR duration_minutes > 0)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
CREATE TABLE wellness_bookings (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY, customer_id BIGINT UNSIGNED NOT NULL,
  service_id BIGINT UNSIGNED NOT NULL, activity_id BIGINT UNSIGNED NULL,
  preferred_at DATETIME NOT NULL,
  status VARCHAR(24) NOT NULL DEFAULT 'requested', notes TEXT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (customer_id) REFERENCES customer_profiles(account_id),
  FOREIGN KEY (service_id) REFERENCES wellness_services(id),
  CHECK (status IN ('requested','confirmed','cancelled','completed'))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
CREATE TABLE membership_tiers (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY, code VARCHAR(40) NOT NULL UNIQUE,
  name VARCHAR(100) NOT NULL, description TEXT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
CREATE TABLE memberships (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY, customer_id BIGINT UNSIGNED NOT NULL,
  tier_id BIGINT UNSIGNED NOT NULL, starts_on DATE NOT NULL, ends_on DATE NULL,
  FOREIGN KEY (customer_id) REFERENCES customer_profiles(account_id),
  FOREIGN KEY (tier_id) REFERENCES membership_tiers(id),
  CHECK (ends_on IS NULL OR ends_on >= starts_on)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
CREATE TABLE point_transactions (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY, membership_id BIGINT UNSIGNED NOT NULL,
  points_delta INT NOT NULL, reason VARCHAR(200) NOT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (membership_id) REFERENCES memberships(id), CHECK (points_delta <> 0)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
CREATE TABLE resort_visits (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  customer_id BIGINT UNSIGNED NOT NULL,
  starts_on DATE NOT NULL, ends_on DATE NOT NULL,
  stay_booking_id BIGINT UNSIGNED NULL UNIQUE,
  day_on DATE NULL,
  discount_source_visit_id BIGINT UNSIGNED NULL UNIQUE,
  UNIQUE KEY uq_visit_day (customer_id, day_on),
  INDEX ix_visit_customer_dates (customer_id, starts_on, ends_on),
  FOREIGN KEY (customer_id) REFERENCES customer_profiles(account_id),
  FOREIGN KEY (stay_booking_id) REFERENCES stay_bookings(id),
  FOREIGN KEY (discount_source_visit_id) REFERENCES resort_visits(id),
  CHECK (ends_on > starts_on),
  CHECK ((stay_booking_id IS NULL) <> (day_on IS NULL))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
CREATE TABLE invoices (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY, customer_id BIGINT UNSIGNED NOT NULL,
  visit_id BIGINT UNSIGNED NULL,
  stay_booking_id BIGINT UNSIGNED NULL UNIQUE,
  golf_booking_id BIGINT UNSIGNED NULL UNIQUE,
  wellness_booking_id BIGINT UNSIGNED NULL UNIQUE,
  membership_id BIGINT UNSIGNED NULL UNIQUE,
  dining_booking_id BIGINT UNSIGNED NULL UNIQUE,
  leisure_booking_id BIGINT UNSIGNED NULL UNIQUE,
  academy_request_id BIGINT UNSIGNED NULL UNIQUE,
  currency CHAR(3) NOT NULL, gross_amount DECIMAL(15,2) NOT NULL,
  discount_percent DECIMAL(5,2) NOT NULL DEFAULT 0, discount_amount DECIMAL(15,2) NOT NULL DEFAULT 0,
  service_charge_percent DECIMAL(5,2) NOT NULL DEFAULT 0,
  service_charge_amount DECIMAL(12,2) NOT NULL DEFAULT 0,
  tax_percent DECIMAL(5,2) NOT NULL DEFAULT 0,
  tax_amount DECIMAL(12,2) NOT NULL DEFAULT 0,
  total_amount DECIMAL(15,2) NOT NULL,
  status VARCHAR(20) NOT NULL DEFAULT 'issued', issued_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (customer_id) REFERENCES customer_profiles(account_id),
  FOREIGN KEY (visit_id) REFERENCES resort_visits(id),
  FOREIGN KEY (stay_booking_id) REFERENCES stay_bookings(id),
  FOREIGN KEY (golf_booking_id) REFERENCES golf_bookings(id),
  FOREIGN KEY (wellness_booking_id) REFERENCES wellness_bookings(id),
  FOREIGN KEY (membership_id) REFERENCES memberships(id),
  CHECK ((stay_booking_id IS NOT NULL) + (golf_booking_id IS NOT NULL) + (wellness_booking_id IS NOT NULL) + (membership_id IS NOT NULL) + (dining_booking_id IS NOT NULL) + (leisure_booking_id IS NOT NULL) + (academy_request_id IS NOT NULL) = 1),
  CHECK (gross_amount >= 0), CHECK (discount_percent BETWEEN 0 AND 100),
  CHECK (discount_amount >= 0), CHECK (service_charge_percent BETWEEN 0 AND 100),
  CHECK (service_charge_amount >= 0), CHECK (tax_percent BETWEEN 0 AND 100),
  CHECK (tax_amount >= 0),
  CHECK (total_amount = gross_amount - discount_amount + service_charge_amount + tax_amount),
  CHECK (total_amount >= 0), CHECK (status IN ('issued','void'))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
-- Bảng bổ sung theo luồng Customer/Admin. Không seed dữ liệu vận hành.
CREATE TABLE property_settings (
  id TINYINT UNSIGNED PRIMARY KEY, property_name VARCHAR(150) NOT NULL,
  contact_email VARCHAR(254) NULL, contact_phone VARCHAR(30) NULL,
  timezone VARCHAR(80) NOT NULL, currency CHAR(3) NOT NULL,
  check_in_time TIME NULL, check_out_time TIME NULL,
  reservation_window_days SMALLINT UNSIGNED NULL,
  CHECK (id = 1)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
CREATE TABLE system_settings (
  setting_key VARCHAR(80) PRIMARY KEY, setting_value JSON NOT NULL,
  updated_by BIGINT UNSIGNED NULL, updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (updated_by) REFERENCES staff_profiles(account_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
CREATE TABLE account_preferences (
  account_id BIGINT UNSIGNED PRIMARY KEY, language_code VARCHAR(10) NULL,
  email_notifications BOOLEAN NOT NULL DEFAULT TRUE,
  dashboard_notifications BOOLEAN NOT NULL DEFAULT TRUE,
  reduced_motion BOOLEAN NOT NULL DEFAULT FALSE,
  FOREIGN KEY (account_id) REFERENCES accounts(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
CREATE TABLE room_blocks (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY, room_id BIGINT UNSIGNED NOT NULL,
  starts_on DATE NOT NULL, ends_on DATE NOT NULL, reason VARCHAR(200) NOT NULL,
  created_by BIGINT UNSIGNED NULL,
  FOREIGN KEY (room_id) REFERENCES rooms(id), FOREIGN KEY (created_by) REFERENCES staff_profiles(account_id),
  CHECK (ends_on > starts_on), INDEX ix_room_block_dates (room_id, starts_on, ends_on)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
CREATE TABLE golf_facilities (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY, course_id VARCHAR(60) NULL,
  name VARCHAR(150) NOT NULL, description TEXT NULL, is_active BOOLEAN NOT NULL DEFAULT TRUE,
  FOREIGN KEY (course_id) REFERENCES golf_courses(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
CREATE TABLE golf_course_holes (
  course_id VARCHAR(60) NOT NULL, hole_number TINYINT UNSIGNED NOT NULL,
  par TINYINT UNSIGNED NULL, yardage SMALLINT UNSIGNED NULL,
  layout_image_url VARCHAR(500) NULL, description TEXT NULL,
  PRIMARY KEY (course_id, hole_number),
  FOREIGN KEY (course_id) REFERENCES golf_courses(id), CHECK (hole_number > 0)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
CREATE TABLE golf_course_gallery (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY, course_id VARCHAR(60) NOT NULL,
  image_url VARCHAR(500) NOT NULL, alt_text VARCHAR(200) NULL, sort_order SMALLINT UNSIGNED NOT NULL DEFAULT 0,
  FOREIGN KEY (course_id) REFERENCES golf_courses(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
CREATE TABLE golf_condition_reports (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY, facility_id BIGINT UNSIGNED NOT NULL,
  reported_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  condition_label VARCHAR(40) NOT NULL, notes TEXT NULL, reported_by BIGINT UNSIGNED NULL,
  FOREIGN KEY (facility_id) REFERENCES golf_facilities(id), FOREIGN KEY (reported_by) REFERENCES staff_profiles(account_id),
  INDEX ix_condition_recent (facility_id, reported_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
CREATE TABLE wellness_rooms (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY, room_code VARCHAR(40) NOT NULL UNIQUE,
  name VARCHAR(150) NOT NULL, service_category VARCHAR(80) NULL,
  is_active BOOLEAN NOT NULL DEFAULT TRUE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
CREATE TABLE wellness_activities (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY, service_id BIGINT UNSIGNED NOT NULL,
  name VARCHAR(150) NOT NULL, name_vi VARCHAR(150) NULL,
  description VARCHAR(500) NULL, description_vi VARCHAR(500) NULL,
  duration_minutes SMALLINT UNSIGNED NULL, is_active BOOLEAN NOT NULL DEFAULT TRUE,
  INDEX idx_wellness_activities_service (service_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
CREATE TABLE therapist_availability (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  therapist_id BIGINT UNSIGNED NOT NULL,
  starts_at DATETIME NOT NULL, ends_at DATETIME NOT NULL,
  status VARCHAR(16) NOT NULL DEFAULT 'open',
  created_by BIGINT UNSIGNED NOT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (therapist_id) REFERENCES staff_profiles(account_id),
  FOREIGN KEY (created_by) REFERENCES staff_profiles(account_id),
  CHECK (ends_at > starts_at), CHECK (status IN ('open','closed')),
  INDEX ix_therapist_availability (therapist_id, starts_at, ends_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
ALTER TABLE wellness_bookings
  ADD COLUMN confirmed_at DATETIME NULL,
  ADD COLUMN wellness_room_id BIGINT UNSIGNED NULL,
  ADD COLUMN therapist_id BIGINT UNSIGNED NULL,
  ADD FOREIGN KEY (wellness_room_id) REFERENCES wellness_rooms(id),
  ADD FOREIGN KEY (therapist_id) REFERENCES staff_profiles(account_id),
  ADD INDEX ix_wellness_schedule (wellness_room_id, confirmed_at);
CREATE TABLE dining_areas (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY, name VARCHAR(150) NOT NULL UNIQUE,
  name_vi VARCHAR(150) NULL, subtitle VARCHAR(150) NULL, subtitle_vi VARCHAR(150) NULL,
  description TEXT NULL, description_vi TEXT NULL,
  min_party_size SMALLINT UNSIGNED NULL, max_party_size SMALLINT UNSIGNED NULL,
  icon_key VARCHAR(60) NULL, is_active BOOLEAN NOT NULL DEFAULT TRUE,
  price_amount DECIMAL(15,2) NULL, price_currency CHAR(3) NULL,
  pricing_unit VARCHAR(24) NULL,
  CHECK (min_party_size IS NULL OR min_party_size > 0),
  CHECK (max_party_size IS NULL OR min_party_size IS NULL OR max_party_size >= min_party_size)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
CREATE TABLE dining_tables (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY, area_id BIGINT UNSIGNED NOT NULL,
  table_code VARCHAR(40) NOT NULL UNIQUE, seats SMALLINT UNSIGNED NOT NULL,
  status VARCHAR(24) NOT NULL DEFAULT 'available',
  FOREIGN KEY (area_id) REFERENCES dining_areas(id), CHECK (seats > 0)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
CREATE TABLE dining_bookings (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY, customer_id BIGINT UNSIGNED NOT NULL,
  area_id BIGINT UNSIGNED NOT NULL, table_id BIGINT UNSIGNED NULL,
  preferred_at DATETIME NOT NULL, party_size SMALLINT UNSIGNED NOT NULL,
  occasion VARCHAR(100) NULL, notes TEXT NULL,
  status VARCHAR(24) NOT NULL DEFAULT 'requested',
  assigned_server_id BIGINT UNSIGNED NULL, created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (customer_id) REFERENCES customer_profiles(account_id),
  FOREIGN KEY (area_id) REFERENCES dining_areas(id),
  FOREIGN KEY (table_id) REFERENCES dining_tables(id),
  FOREIGN KEY (assigned_server_id) REFERENCES staff_profiles(account_id),
  CHECK (party_size > 0), INDEX ix_dining_schedule (area_id, preferred_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
CREATE TABLE leisure_experiences (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY, code VARCHAR(60) NOT NULL UNIQUE,
  name VARCHAR(150) NOT NULL, name_vi VARCHAR(150) NULL,
  category VARCHAR(80) NULL, description TEXT NULL, description_vi TEXT NULL,
  duration_minutes SMALLINT UNSIGNED NULL, image_url VARCHAR(500) NULL,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  price_amount DECIMAL(15,2) NULL, price_currency CHAR(3) NULL,
  pricing_unit VARCHAR(24) NULL,
  CHECK ((price_amount IS NULL AND price_currency IS NULL AND pricing_unit IS NULL)
    OR (price_amount >= 0 AND price_currency IS NOT NULL
      AND pricing_unit IN ('per_person','per_charter')))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
CREATE TABLE leisure_bookings (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY, customer_id BIGINT UNSIGNED NOT NULL,
  experience_id BIGINT UNSIGNED NOT NULL, preferred_at DATETIME NOT NULL,
  notes TEXT NULL, status VARCHAR(24) NOT NULL DEFAULT 'requested',
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (customer_id) REFERENCES customer_profiles(account_id),
  FOREIGN KEY (experience_id) REFERENCES leisure_experiences(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
CREATE TABLE academy_programs (
  id VARCHAR(60) PRIMARY KEY, name VARCHAR(150) NOT NULL, name_vi VARCHAR(150) NULL,
  description TEXT NULL, description_vi TEXT NULL, is_active BOOLEAN NOT NULL DEFAULT TRUE,
  duration_minutes SMALLINT UNSIGNED NULL,
  price_amount DECIMAL(15,2) NULL, price_currency CHAR(3) NULL,
  pricing_unit VARCHAR(24) NULL,
  CHECK (duration_minutes IS NULL OR duration_minutes > 0),
  CHECK ((price_amount IS NULL AND price_currency IS NULL AND pricing_unit IS NULL)
    OR (price_amount >= 0 AND price_currency IS NOT NULL
      AND pricing_unit = 'per_learner_session'))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
CREATE TABLE academy_requests (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY, customer_id BIGINT UNSIGNED NOT NULL,
  program_id VARCHAR(60) NOT NULL, preferred_at DATETIME NOT NULL,
  skill_level VARCHAR(40) NULL, lesson_format VARCHAR(40) NULL,
  participant_count TINYINT UNSIGNED NOT NULL, notes TEXT NULL,
  instructor_id BIGINT UNSIGNED NULL, confirmed_at DATETIME NULL,
  scheduled_end_at DATETIME NULL,
  checked_in_at DATETIME NULL, started_at DATETIME NULL,
  completed_at DATETIME NULL, no_show_at DATETIME NULL,
  status VARCHAR(24) NOT NULL DEFAULT 'requested', created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (customer_id) REFERENCES customer_profiles(account_id),
  FOREIGN KEY (program_id) REFERENCES academy_programs(id),
  FOREIGN KEY (instructor_id) REFERENCES staff_profiles(account_id),
  CHECK (participant_count > 0)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
CREATE TABLE instructor_availability (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  instructor_id BIGINT UNSIGNED NOT NULL,
  starts_at DATETIME NOT NULL, ends_at DATETIME NOT NULL,
  status VARCHAR(16) NOT NULL DEFAULT 'open',
  created_by BIGINT UNSIGNED NOT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (instructor_id) REFERENCES staff_profiles(account_id),
  FOREIGN KEY (created_by) REFERENCES staff_profiles(account_id),
  CHECK (ends_at > starts_at), CHECK (status IN ('open','closed')),
  INDEX ix_instructor_availability (instructor_id, starts_at, ends_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
CREATE TABLE staff_shifts (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  staff_id BIGINT UNSIGNED NOT NULL,
  starts_at DATETIME NOT NULL, ends_at DATETIME NOT NULL,
  status VARCHAR(16) NOT NULL DEFAULT 'open',
  created_by BIGINT UNSIGNED NOT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (staff_id) REFERENCES staff_profiles(account_id),
  FOREIGN KEY (created_by) REFERENCES staff_profiles(account_id),
  CHECK (ends_at > starts_at), CHECK (status IN ('open','closed')),
  INDEX ix_staff_shifts (staff_id, starts_at, ends_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
ALTER TABLE golf_bookings ADD CONSTRAINT fk_golf_assigned_shift
  FOREIGN KEY (assigned_shift_id) REFERENCES staff_shifts(id);
CREATE TABLE booking_contacts (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  stay_booking_id BIGINT UNSIGNED NULL UNIQUE, golf_booking_id BIGINT UNSIGNED NULL UNIQUE,
  wellness_booking_id BIGINT UNSIGNED NULL UNIQUE, dining_booking_id BIGINT UNSIGNED NULL UNIQUE,
  leisure_booking_id BIGINT UNSIGNED NULL UNIQUE, academy_request_id BIGINT UNSIGNED NULL UNIQUE,
  first_name VARCHAR(100) NOT NULL, last_name VARCHAR(100) NOT NULL,
  email VARCHAR(254) NOT NULL, phone VARCHAR(30) NULL,
  FOREIGN KEY (stay_booking_id) REFERENCES stay_bookings(id),
  FOREIGN KEY (golf_booking_id) REFERENCES golf_bookings(id),
  FOREIGN KEY (wellness_booking_id) REFERENCES wellness_bookings(id),
  FOREIGN KEY (dining_booking_id) REFERENCES dining_bookings(id),
  FOREIGN KEY (leisure_booking_id) REFERENCES leisure_bookings(id),
  FOREIGN KEY (academy_request_id) REFERENCES academy_requests(id),
  CHECK ((stay_booking_id IS NOT NULL) + (golf_booking_id IS NOT NULL) + (wellness_booking_id IS NOT NULL) + (dining_booking_id IS NOT NULL) + (leisure_booking_id IS NOT NULL) + (academy_request_id IS NOT NULL) = 1)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
ALTER TABLE invoices
  ADD FOREIGN KEY (dining_booking_id) REFERENCES dining_bookings(id),
  ADD FOREIGN KEY (leisure_booking_id) REFERENCES leisure_bookings(id),
  ADD FOREIGN KEY (academy_request_id) REFERENCES academy_requests(id);
ALTER TABLE point_transactions
  ADD COLUMN invoice_id BIGINT UNSIGNED NULL,
  ADD FOREIGN KEY (invoice_id) REFERENCES invoices(id);
CREATE TABLE inquiries (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY, customer_id BIGINT UNSIGNED NULL,
  first_name VARCHAR(100) NOT NULL, last_name VARCHAR(100) NOT NULL,
  email VARCHAR(254) NOT NULL, phone VARCHAR(30) NULL,
  inquiry_type VARCHAR(80) NOT NULL, preferred_date DATE NULL,
  message TEXT NOT NULL, status VARCHAR(24) NOT NULL DEFAULT 'new',
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (customer_id) REFERENCES customer_profiles(account_id),
  INDEX ix_inquiry_status_date (status, created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
CREATE TABLE support_tickets (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY, customer_id BIGINT UNSIGNED NOT NULL,
  category VARCHAR(80) NOT NULL, subject VARCHAR(200) NOT NULL,
  status VARCHAR(24) NOT NULL DEFAULT 'open', assigned_staff_id BIGINT UNSIGNED NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (customer_id) REFERENCES customer_profiles(account_id),
  FOREIGN KEY (assigned_staff_id) REFERENCES staff_profiles(account_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
CREATE TABLE support_messages (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY, ticket_id BIGINT UNSIGNED NOT NULL,
  author_account_id BIGINT UNSIGNED NOT NULL, body TEXT NOT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (ticket_id) REFERENCES support_tickets(id),
  FOREIGN KEY (author_account_id) REFERENCES accounts(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
CREATE TABLE membership_benefits (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY, code VARCHAR(60) NOT NULL UNIQUE,
  name VARCHAR(150) NOT NULL, description TEXT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
CREATE TABLE room_rates (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY, room_type_id BIGINT UNSIGNED NOT NULL,
  starts_on DATE NOT NULL, ends_on DATE NOT NULL,
  amount DECIMAL(15,2) NOT NULL, currency CHAR(3) NOT NULL,
  FOREIGN KEY (room_type_id) REFERENCES room_types(id),
  CHECK (ends_on >= starts_on), CHECK (amount >= 0),
  INDEX ix_room_rates_dates (room_type_id, starts_on, ends_on)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
CREATE TABLE golf_rates (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY, course_id VARCHAR(60) NOT NULL,
  starts_on DATE NOT NULL, ends_on DATE NOT NULL,
  amount DECIMAL(15,2) NOT NULL, currency CHAR(3) NOT NULL,
  FOREIGN KEY (course_id) REFERENCES golf_courses(id),
  CHECK (ends_on >= starts_on), CHECK (amount >= 0),
  INDEX ix_golf_rates_dates (course_id, starts_on, ends_on)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
CREATE TABLE wellness_rates (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY, service_id BIGINT UNSIGNED NOT NULL,
  starts_on DATE NOT NULL, ends_on DATE NOT NULL,
  amount DECIMAL(15,2) NOT NULL, currency CHAR(3) NOT NULL,
  FOREIGN KEY (service_id) REFERENCES wellness_services(id),
  CHECK (ends_on >= starts_on), CHECK (amount >= 0),
  INDEX ix_wellness_rates_dates (service_id, starts_on, ends_on)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
CREATE TABLE tier_benefits (
  tier_id BIGINT UNSIGNED NOT NULL, benefit_id BIGINT UNSIGNED NOT NULL,
  PRIMARY KEY (tier_id, benefit_id),
  FOREIGN KEY (tier_id) REFERENCES membership_tiers(id),
  FOREIGN KEY (benefit_id) REFERENCES membership_benefits(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
CREATE TABLE offers (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY, code VARCHAR(60) NOT NULL UNIQUE,
  title VARCHAR(200) NOT NULL, description TEXT NULL,
  category VARCHAR(80) NULL, starts_at DATETIME NULL, ends_at DATETIME NULL,
  status VARCHAR(24) NOT NULL DEFAULT 'draft',
  CHECK (ends_at IS NULL OR starts_at IS NULL OR ends_at > starts_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
CREATE TABLE offer_redemptions (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY, offer_id BIGINT UNSIGNED NOT NULL,
  customer_id BIGINT UNSIGNED NOT NULL, invoice_id BIGINT UNSIGNED NULL,
  redeemed_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (offer_id) REFERENCES offers(id),
  FOREIGN KEY (customer_id) REFERENCES customer_profiles(account_id),
  FOREIGN KEY (invoice_id) REFERENCES invoices(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
CREATE TABLE inventory_locations (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY, name VARCHAR(150) NOT NULL UNIQUE,
  department VARCHAR(80) NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
CREATE TABLE inventory_items (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY, sku VARCHAR(60) NOT NULL UNIQUE,
  name VARCHAR(150) NOT NULL, category VARCHAR(80) NULL,
  unit VARCHAR(30) NOT NULL, minimum_quantity DECIMAL(12,3) NULL,
  CHECK (minimum_quantity IS NULL OR minimum_quantity >= 0)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
CREATE TABLE booking_inventory_items (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  item_id BIGINT UNSIGNED NOT NULL, quantity INT UNSIGNED NOT NULL DEFAULT 1,
  stay_booking_id BIGINT UNSIGNED NULL, golf_booking_id BIGINT UNSIGNED NULL,
  wellness_booking_id BIGINT UNSIGNED NULL, dining_booking_id BIGINT UNSIGNED NULL,
  leisure_booking_id BIGINT UNSIGNED NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (item_id) REFERENCES inventory_items(id) ON DELETE CASCADE,
  INDEX idx_bii_item (item_id), INDEX idx_bii_stay (stay_booking_id),
  INDEX idx_bii_golf (golf_booking_id), INDEX idx_bii_wellness (wellness_booking_id),
  INDEX idx_bii_dining (dining_booking_id), INDEX idx_bii_leisure (leisure_booking_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
CREATE TABLE inventory_movements (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY, item_id BIGINT UNSIGNED NOT NULL,
  location_id BIGINT UNSIGNED NOT NULL, quantity_delta DECIMAL(12,3) NOT NULL,
  reason VARCHAR(200) NOT NULL, unit_cost DECIMAL(15,2) NULL,
  currency CHAR(3) NULL, actor_id BIGINT UNSIGNED NULL,
  recorded_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (item_id) REFERENCES inventory_items(id),
  FOREIGN KEY (location_id) REFERENCES inventory_locations(id),
  FOREIGN KEY (actor_id) REFERENCES staff_profiles(account_id),
  CHECK (quantity_delta <> 0), CHECK (unit_cost IS NULL OR unit_cost >= 0),
  CHECK ((unit_cost IS NULL) = (currency IS NULL)),
  INDEX ix_inventory_balance (item_id, location_id, recorded_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
CREATE TABLE expenses (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY, department VARCHAR(80) NOT NULL,
  description VARCHAR(255) NOT NULL, amount DECIMAL(15,2) NOT NULL,
  currency CHAR(3) NOT NULL, status VARCHAR(24) NOT NULL DEFAULT 'pending',
  incurred_on DATE NOT NULL, created_by BIGINT UNSIGNED NULL,
  FOREIGN KEY (created_by) REFERENCES staff_profiles(account_id),
  CHECK (amount >= 0), INDEX ix_expense_date (incurred_on, department)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
CREATE TABLE notifications (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY, recipient_id BIGINT UNSIGNED NOT NULL,
  title VARCHAR(200) NOT NULL, body TEXT NOT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP, read_at DATETIME NULL,
  FOREIGN KEY (recipient_id) REFERENCES accounts(id),
  INDEX ix_notification_unread (recipient_id, read_at, created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
CREATE TABLE booking_status_events (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  stay_booking_id BIGINT UNSIGNED NULL, golf_booking_id BIGINT UNSIGNED NULL,
  wellness_booking_id BIGINT UNSIGNED NULL, dining_booking_id BIGINT UNSIGNED NULL,
  leisure_booking_id BIGINT UNSIGNED NULL, academy_request_id BIGINT UNSIGNED NULL,
  old_status VARCHAR(24) NULL, new_status VARCHAR(24) NOT NULL,
  actor_id BIGINT UNSIGNED NULL, reason VARCHAR(255) NULL,
  changed_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (stay_booking_id) REFERENCES stay_bookings(id),
  FOREIGN KEY (golf_booking_id) REFERENCES golf_bookings(id),
  FOREIGN KEY (wellness_booking_id) REFERENCES wellness_bookings(id),
  FOREIGN KEY (dining_booking_id) REFERENCES dining_bookings(id),
  FOREIGN KEY (leisure_booking_id) REFERENCES leisure_bookings(id),
  FOREIGN KEY (academy_request_id) REFERENCES academy_requests(id),
  FOREIGN KEY (actor_id) REFERENCES accounts(id),
  CHECK ((stay_booking_id IS NOT NULL) + (golf_booking_id IS NOT NULL) + (wellness_booking_id IS NOT NULL) + (dining_booking_id IS NOT NULL) + (leisure_booking_id IS NOT NULL) + (academy_request_id IS NOT NULL) = 1)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
CREATE TABLE audit_events (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY, actor_id BIGINT UNSIGNED NULL,
  action VARCHAR(100) NOT NULL, entity_type VARCHAR(80) NOT NULL,
  entity_id VARCHAR(80) NOT NULL, details JSON NULL,
  occurred_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (actor_id) REFERENCES accounts(id),
  INDEX ix_audit_entity (entity_type, entity_id, occurred_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
CREATE TABLE invoice_lines (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY, invoice_id BIGINT UNSIGNED NOT NULL,
  description VARCHAR(255) NOT NULL, quantity DECIMAL(10,2) NOT NULL,
  unit_amount DECIMAL(15,2) NOT NULL, amount DECIMAL(15,2) NOT NULL,
  FOREIGN KEY (invoice_id) REFERENCES invoices(id),
  CHECK (quantity > 0)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
CREATE TABLE payments (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY, invoice_id BIGINT UNSIGNED NOT NULL,
  amount DECIMAL(15,2) NOT NULL, currency CHAR(3) NOT NULL,
  status VARCHAR(20) NOT NULL, provider_reference VARCHAR(150) NULL UNIQUE,
  paid_at DATETIME NULL, created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (invoice_id) REFERENCES invoices(id),
  CHECK (amount > 0), CHECK (status IN ('pending','succeeded','failed','refunded'))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
CREATE TABLE ai_conversations (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  customer_id BIGINT UNSIGNED NULL, guest_hash CHAR(64) NULL,
  status VARCHAR(20) NOT NULL DEFAULT 'open',
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (customer_id) REFERENCES customer_profiles(account_id),
  INDEX ix_ai_conversations_customer (customer_id, updated_at),
  INDEX ix_ai_conversations_guest (guest_hash, updated_at),
  INDEX ix_ai_conversations_status (status, updated_at),
  CHECK ((customer_id IS NULL) <> (guest_hash IS NULL)),
  CHECK (status IN ('open','needs_staff','resolved'))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
CREATE TABLE ai_messages (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  conversation_id BIGINT UNSIGNED NOT NULL,
  sender VARCHAR(20) NOT NULL, content TEXT NOT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (conversation_id) REFERENCES ai_conversations(id),
  INDEX ix_ai_messages_conversation (conversation_id, id),
  CHECK (sender IN ('customer','assistant','admin'))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
CREATE TABLE ai_guest_contacts (
  conversation_id BIGINT UNSIGNED PRIMARY KEY,
  guest_name VARCHAR(120) NOT NULL,
  phone VARCHAR(30) NOT NULL,
  service_type VARCHAR(20) NOT NULL,
  consented_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (conversation_id) REFERENCES ai_conversations(id),
  CHECK (service_type IN ('stay','golf','other'))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
CREATE TABLE ai_knowledge (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  title VARCHAR(180) NOT NULL, body TEXT NOT NULL,
  source_label VARCHAR(255) NULL, language CHAR(2) NOT NULL DEFAULT 'vi',
  status VARCHAR(20) NOT NULL DEFAULT 'draft',
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX ix_ai_knowledge_status (status, language),
  CHECK (language IN ('vi','en')),
  CHECK (status IN ('draft','approved','archived'))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
