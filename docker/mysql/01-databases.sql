CREATE DATABASE IF NOT EXISTS restaurant_management_test;
CREATE DATABASE IF NOT EXISTS restaurant_management_shadow;
GRANT ALL PRIVILEGES ON `restaurant_management%`.* TO 'restaurant'@'%';
