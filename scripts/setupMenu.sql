-- Setup script: adds the categories and the starting menu for Tabliya
-- Run once in MySQL Workbench (after node server.js has made the tables)
USE tabliya;

INSERT INTO CATEGORIES (NAME) VALUES
('Breakfast'), ('Mains'), ('Sandwiches'), ('Desserts'), ('Drinks');

-- CATEGORY_ID: 1 Breakfast, 2 Mains, 3 Sandwiches, 4 Desserts, 5 Drinks
INSERT INTO MENU_ITEMS (CATEGORY_ID, NAME, DESCRIPTION, PRICE, IMAGE) VALUES
(1, 'Ful Medames', 'Slow-cooked fava beans with olive oil, cumin and lemon', 45.00, 'ful.jpg'),
(1, 'Ta''meya Plate', 'Egyptian falafel made with fava beans, with tahini and salad', 50.00, 'tameya.jpg'),
(1, 'Shakshuka', 'Eggs cooked in a spiced tomato and pepper sauce', 70.00, 'shakshuka.jpg'),
(2, 'Koshari', 'Rice, lentils and pasta with tomato sauce and crispy onions', 65.00, 'koshari.jpg'),
(2, 'Molokhia with Chicken', 'Molokhia with roast chicken and vermicelli rice', 180.00, 'molokhia.jpg'),
(2, 'Mixed Grill Platter', 'Kofta, shish tawook and grilled vegetables with bread', 350.00, 'mixed-grill.jpg'),
(3, 'Hawawshi', 'Baladi bread stuffed with spiced minced meat', 90.00, 'hawawshi.jpg'),
(3, 'Alexandrian Liver Sandwich', 'Spicy liver with green peppers in a baguette', 60.00, 'liver-sandwich.jpg'),
(3, 'Chicken Shawarma Wrap', 'Chicken shawarma with garlic sauce and pickles', 95.00, 'shawarma.jpg'),
(4, 'Om Ali', 'Warm pastry pudding with milk, nuts and raisins', 75.00, 'om-ali.jpg'),
(4, 'Roz bel Laban', 'Creamy rice pudding with cinnamon', 45.00, 'roz-bel-laban.jpg'),
(4, 'Basbousa', 'Semolina cake soaked in syrup', 40.00, 'basbousa.jpg'),
(5, 'Egyptian Tea', 'Black tea with fresh mint', 20.00, 'tea.jpg'),
(5, 'Sugarcane Juice', 'Freshly pressed asab', 30.00, 'asab.jpg'),
(5, 'Turkish Coffee', 'Traditional coffee served with Turkish delight', 35.00, 'turkish-coffee.jpg');