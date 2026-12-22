CREATE DATABASE IF NOT EXISTS purchase_order_db;
USE purchase_order_db;

CREATE TABLE IF NOT EXISTS products (
    product_id INT PRIMARY KEY,
    product_code VARCHAR(20) NOT NULL UNIQUE,
    product_name VARCHAR(100) NOT NULL UNIQUE,
    uom VARCHAR(20) NOT NULL,
    unit_price DECIMAL(12, 2) NOT NULL,
    status VARCHAR(10) NOT NULL
);

CREATE TABLE IF NOT EXISTS suppliers (
    supplier_id INT PRIMARY KEY,
    supplier_code VARCHAR(20) NOT NULL UNIQUE,
    supplier_name VARCHAR(100) NOT NULL UNIQUE,
    address VARCHAR(250) NOT NULL,
    status VARCHAR(10) NOT NULL
);

CREATE TABLE IF NOT EXISTS purchase_orders (
    po_id INT AUTO_INCREMENT PRIMARY KEY,
    po_number VARCHAR(20) NOT NULL UNIQUE,
    po_date DATE NOT NULL,
    supplier_id INT NOT NULL,
    supplier_address VARCHAR(250) NOT NULL,
    expected_delivery_date DATE NOT NULL,
    remarks VARCHAR(250) NULL,
    grand_total DECIMAL(14, 2) NOT NULL,
    email_id VARCHAR(100) NULL,
    mobile_number VARCHAR(20) NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_po_supplier FOREIGN KEY (supplier_id) REFERENCES suppliers(supplier_id)
);

CREATE TABLE IF NOT EXISTS purchase_order_items (
    item_id INT AUTO_INCREMENT PRIMARY KEY,
    po_id INT NOT NULL,
    product_id INT NOT NULL,
    uom VARCHAR(20) NOT NULL,
    quantity INT NOT NULL,
    unit_price DECIMAL(12, 2) NOT NULL,
    amount DECIMAL(14, 2) NOT NULL,
    CONSTRAINT fk_poi_po FOREIGN KEY (po_id) REFERENCES purchase_orders(po_id) ON DELETE CASCADE,
    CONSTRAINT fk_poi_product FOREIGN KEY (product_id) REFERENCES products(product_id),
    CONSTRAINT uq_po_product UNIQUE (po_id, product_id)
);

-- Section 5: Sample Data - Product Master (10 products)
INSERT INTO products (product_id, product_code, product_name, uom, unit_price, status) VALUES
(101, 'P-1001', 'A4 Paper Ream', 'Box', 250.00, 'Active'),
(102, 'P-1002', 'Printer Toner', 'Nos', 3200.00, 'Active'),
(103, 'P-1003', 'Office Chair', 'Nos', 4500.00, 'Active'),
(104, 'P-1004', 'Whiteboard Marker Set', 'Box', 180.50, 'Active'),
(105, 'P-1005', 'Floor Cleaning Liquid', 'Litre', 95.75, 'Active'),
(106, 'P-1006', 'LAN Cable Cat6', 'Metre', 22.40, 'Active'),
(107, 'P-1007', 'Basmati Rice', 'Kg', 112.00, 'Active'),
(108, 'P-1008', 'Stapler Heavy Duty', 'Nos', 425.00, 'Active'),
(109, 'P-1009', 'Hand Sanitizer', 'Litre', 310.25, 'Active'),
(110, 'P-1010', 'Ball Pen Blue', 'Box', 60.00, 'Inactive')
ON DUPLICATE KEY UPDATE
    product_code = VALUES(product_code),
    product_name = VALUES(product_name),
    uom = VALUES(uom),
    unit_price = VALUES(unit_price),
    status = VALUES(status);

-- Section 5: Sample Data - Supplier Master (10 suppliers)
INSERT INTO suppliers (supplier_id, supplier_code, supplier_name, address, status) VALUES
(201, 'S-1001', 'Sri Ram Stationers', 'No. 12, Anna Salai, Chennai, Tamil Nadu - 600002', 'Active'),
(202, 'S-1002', 'Global Office Supplies Pvt. Ltd.', '45, MG Road, Bengaluru, Karnataka - 560001', 'Active'),
(203, 'S-1003', 'Kumar & Sons Furniture', '78, Avinashi Road, Coimbatore, Tamil Nadu - 641018', 'Active'),
(204, 'S-1004', 'Tech Print Solutions', 'Plot 5, Guindy Industrial Estate, Chennai, Tamil Nadu - 600032', 'Active'),
(205, 'S-1005', 'Clean & Care Enterprises', '23, Bypass Road, Madurai, Tamil Nadu - 625010', 'Active'),
(206, 'S-1006', 'Netlink Cables Co.', '9, Industrial Area Phase 2, Hosur, Tamil Nadu - 635126', 'Active'),
(207, 'S-1007', 'Annapoorna Traders', '101, Big Bazaar Street, Tiruchirappalli, Tamil Nadu - 620008', 'Active'),
(208, 'S-1008', 'V.K. Hardware Mart', '56, Main Road, Salem, Tamil Nadu - 636001', 'Active'),
(209, 'S-1009', 'Medi Safe Distributors', '14, Trunk Road, Puducherry - 605001', 'Active'),
(210, 'S-1010', 'Pen & Paper House', '3, Car Street, Tirunelveli, Tamil Nadu - 627006', 'Inactive')
ON DUPLICATE KEY UPDATE
    supplier_code = VALUES(supplier_code),
    supplier_name = VALUES(supplier_name),
    address = VALUES(address),
    status = VALUES(status);
