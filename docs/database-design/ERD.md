# ERD toàn hệ thống

Mermaid dùng tên bảng đúng với [database.sql](database.sql), gồm **66 thực thể** và **104 quan hệ FK**. Sơ đồ hiển thị PK/FK và vài thuộc tính nhận diện để dễ đọc; danh sách đầy đủ cột, kiểu và CHECK ở [database-schema.md](database-schema.md) và SQL. Cạnh 1–N có thể có 0 dòng con; FK nullable vẫn ghi mối liên kết, không hàm ý đã gán tài nguyên. DDL là nguồn cardinality chính xác.

```mermaid
erDiagram
  accounts {
    number id PK
    string email
    string status
    number session_version
  }
  roles {
    number id PK
    string code
    string name
  }
  account_roles {
    number account_id PK
    number role_id PK
  }
  customer_profiles {
    number account_id PK
  }
  ai_conversations {
    number id PK
    number customer_id FK
    string guest_hash
    string status
  }
  ai_messages {
    number id PK
    number conversation_id FK
    string sender
  }
  ai_knowledge {
    number id PK
    string title
    string status
  }
  staff_profiles {
    number account_id PK
  }
  staff_invitations {
    number id PK
    number account_id FK
    string token_hash
    datetime expires_at
    number created_by FK
  }
  account_password_resets {
    number id PK
    number account_id FK
    string kind
    string token_hash
    datetime expires_at
  }
  room_types {
    number id PK
    string code
    string name
  }
  rooms {
    number id PK
    number room_type_id FK
    string status
    datetime housekeeping_ready_at
  }
  stay_bookings {
    number id PK
    number customer_id FK
    string status
  }
  stay_booking_rooms {
    number id PK
    number booking_id FK
    number room_type_id FK
    number room_id FK
    number preferred_room_id FK
    datetime checked_in_at
    datetime checked_out_at
    number checked_in_by FK
    number checked_out_by FK
  }
  golf_courses {
    string id PK
    string name
  }
  tee_times {
    number id PK
    string course_id FK
    datetime starts_at
    string status
  }
  golf_bookings {
    number id PK
    number customer_id FK
    string course_id FK
    number tee_time_id FK
    string status
  }
  golf_booking_players {
    number id PK
    number booking_id FK
    number customer_id FK
  }
  golf_addons {
    string id PK
    string name
      number price_amount
      string price_currency
      string pricing_unit
  }
  golf_booking_addons {
    number booking_id PK
    string addon_id PK
  }
  wellness_services {
    number id PK
    string name
  }
  wellness_bookings {
    number id PK
    number customer_id FK
    number service_id FK
    datetime preferred_at
    string status
    number wellness_room_id FK
    number therapist_id FK
  }
  membership_tiers {
    number id PK
    string code
    string name
  }
  memberships {
    number id PK
    number customer_id FK
    number tier_id FK
  }
  point_transactions {
    number id PK
    number membership_id FK
    number invoice_id FK
  }
  resort_visits {
    number id PK
    number customer_id FK
    date starts_on
    date ends_on
    number stay_booking_id FK
    date day_on
    number discount_source_visit_id FK
  }
  invoices {
    number id PK
    number customer_id FK
    number visit_id FK
    number stay_booking_id FK
    number golf_booking_id FK
    number wellness_booking_id FK
    number membership_id FK
    number dining_booking_id FK
    number leisure_booking_id FK
    number academy_request_id FK
    string status
  }
  property_settings {
    number id PK
  }
  system_settings {
    string setting_key PK
    number updated_by FK
  }
  account_preferences {
    number account_id PK
  }
  room_blocks {
    number id PK
    number room_id FK
    number created_by FK
  }
  golf_facilities {
    number id PK
    string course_id FK
    string name
  }
  golf_course_holes {
    string course_id PK
    number hole_number PK
  }
  golf_course_gallery {
    number id PK
    string course_id FK
  }
  golf_condition_reports {
    number id PK
    number facility_id FK
    number reported_by FK
  }
  wellness_rooms {
    number id PK
    string name
  }
  therapist_availability {
    number id PK
    number therapist_id FK
    datetime starts_at
    datetime ends_at
    string status
    number created_by FK
  }
  dining_areas {
    number id PK
    string name
  }
  dining_tables {
    number id PK
    number area_id FK
    string status
  }
  dining_bookings {
    number id PK
    number customer_id FK
    number area_id FK
    number table_id FK
    datetime preferred_at
    string status
    number assigned_server_id FK
  }
  leisure_experiences {
    number id PK
    string code
    string name
    number price_amount
    string price_currency
    string pricing_unit
  }
  leisure_bookings {
    number id PK
    number customer_id FK
    number experience_id FK
    datetime preferred_at
    string status
  }
  academy_programs {
    string id PK
    string name
    number duration_minutes
    number price_amount
    string price_currency
    string pricing_unit
  }
  academy_requests {
    number id PK
    number customer_id FK
    string program_id FK
    datetime preferred_at
    number instructor_id FK
    datetime scheduled_end_at
    string status
  }
  instructor_availability {
    number id PK
    number instructor_id FK
    datetime starts_at
    datetime ends_at
    string status
    number created_by FK
  }
  staff_shifts {
    number id PK
    number staff_id FK
    datetime starts_at
    datetime ends_at
    string status
    number created_by FK
  }
  booking_contacts {
    number id PK
    number stay_booking_id FK
    number golf_booking_id FK
    number wellness_booking_id FK
    number dining_booking_id FK
    number leisure_booking_id FK
    number academy_request_id FK
    string email
  }
  inquiries {
    number id PK
    number customer_id FK
    string email
    string status
  }
  support_tickets {
    number id PK
    number customer_id FK
    string status
    number assigned_staff_id FK
  }
  support_messages {
    number id PK
    number ticket_id FK
    number author_account_id FK
  }
  membership_benefits {
    number id PK
    string code
    string name
  }
  room_rates {
    number id PK
    number room_type_id FK
    number amount
  }
  golf_rates {
    number id PK
    string course_id FK
    number amount
  }
  wellness_rates {
    number id PK
    number service_id FK
    number amount
  }
  tier_benefits {
    number tier_id PK
    number benefit_id PK
  }
  offers {
    number id PK
    string code
    string title
    datetime starts_at
    string status
  }
  offer_redemptions {
    number id PK
    number offer_id FK
    number customer_id FK
    number invoice_id FK
  }
  inventory_locations {
    number id PK
    string name
  }
  inventory_items {
    number id PK
    string name
  }
  inventory_movements {
    number id PK
    number item_id FK
    number location_id FK
    number actor_id FK
  }
  expenses {
    number id PK
    number amount
    string status
    number created_by FK
  }
  notifications {
    number id PK
    number recipient_id FK
    string title
  }
  booking_status_events {
    number id PK
    number stay_booking_id FK
    number golf_booking_id FK
    number wellness_booking_id FK
    number dining_booking_id FK
    number leisure_booking_id FK
    number academy_request_id FK
    number actor_id FK
  }
  audit_events {
    number id PK
    number actor_id FK
  }
  invoice_lines {
    number id PK
    number invoice_id FK
    number amount
  }
  payments {
    number id PK
    number invoice_id FK
    number amount
    string status
  }
  accounts ||--o| account_roles : "account_id"
  roles ||--o| account_roles : "role_id"
  accounts ||--o| customer_profiles : "account_id"
  accounts ||--o| staff_profiles : "account_id"
  staff_profiles ||--o| staff_invitations : "account_id"
  staff_profiles ||--o{ staff_invitations : "created_by"
  accounts ||--o{ account_password_resets : "account_id"
  room_types ||--o{ rooms : "room_type_id"
  customer_profiles ||--o{ stay_bookings : "customer_id"
  stay_bookings ||--o{ stay_booking_rooms : "booking_id"
  staff_profiles ||--o{ stay_booking_rooms : "checked_in_by"
  staff_profiles ||--o{ stay_booking_rooms : "checked_out_by"
  room_types ||--o{ stay_booking_rooms : "room_type_id"
  rooms ||--o{ stay_booking_rooms : "room_id_room_type_id"
  rooms ||--o{ stay_booking_rooms : "preferred_room_id_room_type_id"
  golf_courses ||--o{ tee_times : "course_id"
  customer_profiles ||--o{ golf_bookings : "customer_id"
  golf_courses ||--o{ golf_bookings : "course_id"
  tee_times ||--o{ golf_bookings : "tee_time_id_course_id"
  golf_bookings ||--o{ golf_booking_players : "booking_id"
  customer_profiles ||--o{ golf_booking_players : "customer_id"
  golf_bookings ||--o| golf_booking_addons : "booking_id"
  golf_addons ||--o| golf_booking_addons : "addon_id"
  customer_profiles ||--o{ wellness_bookings : "customer_id"
  wellness_services ||--o{ wellness_bookings : "service_id"
  customer_profiles ||--o{ memberships : "customer_id"
  membership_tiers ||--o{ memberships : "tier_id"
  memberships ||--o{ point_transactions : "membership_id"
  customer_profiles ||--o{ invoices : "customer_id"
  customer_profiles ||--o{ resort_visits : "customer_id"
  stay_bookings o|--o| resort_visits : "stay_booking_id"
  resort_visits o|--o| resort_visits : "discount_source_visit_id"
  resort_visits o|--o{ invoices : "visit_id"
  stay_bookings ||--o| invoices : "stay_booking_id"
  golf_bookings ||--o| invoices : "golf_booking_id"
  wellness_bookings ||--o| invoices : "wellness_booking_id"
  memberships ||--o| invoices : "membership_id"
  staff_profiles ||--o{ system_settings : "updated_by"
  accounts ||--o| account_preferences : "account_id"
  rooms ||--o{ room_blocks : "room_id"
  staff_profiles ||--o{ room_blocks : "created_by"
  golf_courses ||--o{ golf_facilities : "course_id"
  golf_courses ||--o| golf_course_holes : "course_id"
  golf_courses ||--o{ golf_course_gallery : "course_id"
  golf_facilities ||--o{ golf_condition_reports : "facility_id"
  staff_profiles ||--o{ golf_condition_reports : "reported_by"
  dining_areas ||--o{ dining_tables : "area_id"
  customer_profiles ||--o{ dining_bookings : "customer_id"
  dining_areas ||--o{ dining_bookings : "area_id"
  dining_tables ||--o{ dining_bookings : "table_id"
  staff_profiles ||--o{ dining_bookings : "assigned_server_id"
  customer_profiles ||--o{ leisure_bookings : "customer_id"
  leisure_experiences ||--o{ leisure_bookings : "experience_id"
  customer_profiles ||--o{ academy_requests : "customer_id"
  academy_programs ||--o{ academy_requests : "program_id"
  staff_profiles ||--o{ academy_requests : "instructor_id"
  staff_profiles ||--o{ instructor_availability : "instructor_id"
  staff_profiles ||--o{ instructor_availability : "created_by"
  staff_profiles ||--o{ staff_shifts : "staff_id"
  staff_profiles ||--o{ staff_shifts : "created_by"
  stay_bookings ||--o| booking_contacts : "stay_booking_id"
  golf_bookings ||--o| booking_contacts : "golf_booking_id"
  wellness_bookings ||--o| booking_contacts : "wellness_booking_id"
  dining_bookings ||--o| booking_contacts : "dining_booking_id"
  leisure_bookings ||--o| booking_contacts : "leisure_booking_id"
  academy_requests ||--o| booking_contacts : "academy_request_id"
  customer_profiles ||--o{ inquiries : "customer_id"
  customer_profiles ||--o{ support_tickets : "customer_id"
  staff_profiles ||--o{ support_tickets : "assigned_staff_id"
  support_tickets ||--o{ support_messages : "ticket_id"
  accounts ||--o{ support_messages : "author_account_id"
  room_types ||--o{ room_rates : "room_type_id"
  golf_courses ||--o{ golf_rates : "course_id"
  wellness_services ||--o{ wellness_rates : "service_id"
  membership_tiers ||--o| tier_benefits : "tier_id"
  membership_benefits ||--o| tier_benefits : "benefit_id"
  offers ||--o{ offer_redemptions : "offer_id"
  customer_profiles ||--o{ offer_redemptions : "customer_id"
  invoices ||--o{ offer_redemptions : "invoice_id"
  inventory_items ||--o{ inventory_movements : "item_id"
  inventory_locations ||--o{ inventory_movements : "location_id"
  staff_profiles ||--o{ inventory_movements : "actor_id"
  staff_profiles ||--o{ expenses : "created_by"
  accounts ||--o{ notifications : "recipient_id"
  stay_bookings ||--o{ booking_status_events : "stay_booking_id"
  golf_bookings ||--o{ booking_status_events : "golf_booking_id"
  wellness_bookings ||--o{ booking_status_events : "wellness_booking_id"
  dining_bookings ||--o{ booking_status_events : "dining_booking_id"
  leisure_bookings ||--o{ booking_status_events : "leisure_booking_id"
  academy_requests ||--o{ booking_status_events : "academy_request_id"
  accounts ||--o{ booking_status_events : "actor_id"
  accounts ||--o{ audit_events : "actor_id"
  invoices ||--o{ invoice_lines : "invoice_id"
  invoices ||--o{ payments : "invoice_id"
  wellness_rooms ||--o{ wellness_bookings : "wellness_room_id"
  staff_profiles ||--o{ wellness_bookings : "therapist_id"
  staff_profiles ||--o{ therapist_availability : "therapist_id"
  staff_profiles ||--o{ therapist_availability : "created_by"
  dining_bookings ||--o| invoices : "dining_booking_id"
  leisure_bookings ||--o| invoices : "leisure_booking_id"
  academy_requests ||--o| invoices : "academy_request_id"
  invoices ||--o{ point_transactions : "invoice_id"
  customer_profiles ||--o{ ai_conversations : "customer_id"
  ai_conversations ||--o{ ai_messages : "conversation_id"
```

Một số quan hệ xuyên dịch vụ (hóa đơn/contact/lịch sử trạng thái) dùng các FK tùy chọn với CHECK đúng một nguồn, như đặc tả. Không có cạnh nối trực tiếp giữa hai booking chỉ vì cùng khách.
