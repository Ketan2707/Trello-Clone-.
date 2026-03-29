-- Sample data (run after schema.sql). Uses fixed UUIDs for predictable references.

INSERT INTO members (id, name, initials, avatar_color) VALUES
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaa1', 'Alex Morgan', 'AM', '#0079bf'),
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaa2', 'Sam Lee', 'SL', '#61bd4f'),
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaa3', 'Jordan Kim', 'JK', '#f2d600')
ON CONFLICT (id) DO NOTHING;

INSERT INTO boards (id, title, background) VALUES
  ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbb1', 'Team Planning', 'blue')
ON CONFLICT (id) DO NOTHING;

INSERT INTO lists (id, board_id, title, position) VALUES
  ('cccccccc-cccc-cccc-cccc-ccccccccccc1', 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbb1', 'To Do', 0),
  ('cccccccc-cccc-cccc-cccc-ccccccccccc2', 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbb1', 'Doing', 1),
  ('cccccccc-cccc-cccc-cccc-ccccccccccc3', 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbb1', 'Done', 2)
ON CONFLICT (id) DO NOTHING;

INSERT INTO labels (id, board_id, name, color) VALUES
  ('dddddddd-dddd-dddd-dddd-ddddddddddd1', 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbb1', 'Urgent', '#eb5a46'),
  ('dddddddd-dddd-dddd-dddd-ddddddddddd2', 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbb1', 'Design', '#0079bf'),
  ('dddddddd-dddd-dddd-dddd-ddddddddddd3', 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbb1', 'Release', '#61bd4f')
ON CONFLICT (id) DO NOTHING;

INSERT INTO cards (id, board_id, list_id, title, description, position, due_date, archived) VALUES
  ('eeeeeeee-eeee-eeee-eeee-eeeeeeeeeee1', 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbb1', 'cccccccc-cccc-cccc-cccc-ccccccccccc1',
   'Kickoff meeting', 'Align on goals and timeline.', 0, CURRENT_DATE + 3, false),
  ('eeeeeeee-eeee-eeee-eeee-eeeeeeeeeee2', 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbb1', 'cccccccc-cccc-cccc-cccc-ccccccccccc1',
   'Draft wireframes', NULL, 1, NULL, false),
  ('eeeeeeee-eeee-eeee-eeee-eeeeeeeeeee3', 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbb1', 'cccccccc-cccc-cccc-cccc-ccccccccccc2',
   'API integration', 'Hook up REST endpoints.', 0, NULL, false)
ON CONFLICT (id) DO NOTHING;

INSERT INTO card_labels (card_id, label_id) VALUES
  ('eeeeeeee-eeee-eeee-eeee-eeeeeeeeeee1', 'dddddddd-dddd-dddd-dddd-ddddddddddd1'),
  ('eeeeeeee-eeee-eeee-eeee-eeeeeeeeeee2', 'dddddddd-dddd-dddd-dddd-ddddddddddd2')
ON CONFLICT DO NOTHING;

INSERT INTO card_members (card_id, member_id) VALUES
  ('eeeeeeee-eeee-eeee-eeee-eeeeeeeeeee1', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaa1'),
  ('eeeeeeee-eeee-eeee-eeee-eeeeeeeeeee3', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaa2')
ON CONFLICT DO NOTHING;

INSERT INTO checklists (id, card_id, title, position) VALUES
  ('ffffffff-ffff-ffff-ffff-fffffffffff1', 'eeeeeeee-eeee-eeee-eeee-eeeeeeeeeee1', 'Prep', 0)
ON CONFLICT (id) DO NOTHING;

INSERT INTO checklist_items (id, checklist_id, title, done, position) VALUES
  ('99999999-9999-9999-9999-999999999991', 'ffffffff-ffff-ffff-ffff-fffffffffff1', 'Send agenda', true, 0),
  ('99999999-9999-9999-9999-999999999992', 'ffffffff-ffff-ffff-ffff-fffffffffff1', 'Book room', false, 1)
ON CONFLICT (id) DO NOTHING;
