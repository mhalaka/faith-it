ALTER TABLE faith.profiles ADD COLUMN patron_saint_name text CHECK (char_length(patron_saint_name) <= 100);
