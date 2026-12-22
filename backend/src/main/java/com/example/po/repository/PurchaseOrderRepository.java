package com.example.po.repository;

import com.example.po.model.Product;
import com.example.po.model.PurchaseOrderItemResponse;
import com.example.po.model.PurchaseOrderResponse;
import com.example.po.model.Supplier;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.core.RowMapper;
import org.springframework.jdbc.support.GeneratedKeyHolder;
import org.springframework.jdbc.support.KeyHolder;
import org.springframework.stereotype.Repository;

import java.math.BigDecimal;
import java.sql.Date;
import java.sql.PreparedStatement;
import java.sql.Statement;
import java.util.List;
import java.util.Optional;

@Repository
public class PurchaseOrderRepository {

    private final JdbcTemplate jdbcTemplate;

    public PurchaseOrderRepository(JdbcTemplate jdbcTemplate) {
        this.jdbcTemplate = jdbcTemplate;
    }

    private final RowMapper<Supplier> supplierMapper = (rs, rowNum) -> {
        Supplier s = new Supplier();
        s.setSupplierId(rs.getInt("supplier_id"));
        s.setSupplierCode(rs.getString("supplier_code"));
        s.setSupplierName(rs.getString("supplier_name"));
        s.setAddress(rs.getString("address"));
        s.setStatus(rs.getString("status"));
        return s;
    };

    private final RowMapper<Product> productMapper = (rs, rowNum) -> {
        Product p = new Product();
        p.setProductId(rs.getInt("product_id"));
        p.setProductCode(rs.getString("product_code"));
        p.setProductName(rs.getString("product_name"));
        p.setUom(rs.getString("uom"));
        p.setUnitPrice(rs.getBigDecimal("unit_price"));
        p.setStatus(rs.getString("status"));
        return p;
    };

    public List<Supplier> findActiveSuppliers() {
        String sql = "SELECT supplier_id, supplier_code, supplier_name, address, status " +
                     "FROM suppliers WHERE status = 'Active' ORDER BY supplier_id";
        return jdbcTemplate.query(sql, supplierMapper);
    }

    public List<Product> findActiveProducts() {
        String sql = "SELECT product_id, product_code, product_name, uom, unit_price, status " +
                     "FROM products WHERE status = 'Active' ORDER BY product_id";
        return jdbcTemplate.query(sql, productMapper);
    }

    public Optional<Supplier> findActiveSupplierById(int supplierId) {
        String sql = "SELECT supplier_id, supplier_code, supplier_name, address, status " +
                     "FROM suppliers WHERE supplier_id = ? AND status = 'Active'";
        List<Supplier> list = jdbcTemplate.query(sql, supplierMapper, supplierId);
        return list.stream().findFirst();
    }

    public Optional<Product> findActiveProductById(int productId) {
        String sql = "SELECT product_id, product_code, product_name, uom, unit_price, status " +
                     "FROM products WHERE product_id = ? AND status = 'Active'";
        List<Product> list = jdbcTemplate.query(sql, productMapper, productId);
        return list.stream().findFirst();
    }

    public String getNextPoNumber() {
        String sql = "SELECT COALESCE(MAX(po_id), 0) + 1 FROM purchase_orders";
        Integer nextId = jdbcTemplate.queryForObject(sql, Integer.class);
        int num = (nextId == null) ? 1 : nextId;
        return String.format("PO-%04d", num);
    }

    public int insertPurchaseOrder(
            String poNumber,
            Date poDate,
            int supplierId,
            String supplierAddress,
            Date expectedDeliveryDate,
            String remarks,
            BigDecimal grandTotal,
            String emailId,
            String mobileNumber
    ) {
        String sql = "INSERT INTO purchase_orders " +
                     "(po_number, po_date, supplier_id, supplier_address, expected_delivery_date, remarks, grand_total, email_id, mobile_number) " +
                     "VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)";

        KeyHolder keyHolder = new GeneratedKeyHolder();
        jdbcTemplate.update(connection -> {
            PreparedStatement ps = connection.prepareStatement(sql, Statement.RETURN_GENERATED_KEYS);
            ps.setString(1, poNumber);
            ps.setDate(2, poDate);
            ps.setInt(3, supplierId);
            ps.setString(4, supplierAddress);
            ps.setDate(5, expectedDeliveryDate);
            ps.setString(6, remarks);
            ps.setBigDecimal(7, grandTotal);
            ps.setString(8, emailId);
            ps.setString(9, mobileNumber);
            return ps;
        }, keyHolder);

        Number key = keyHolder.getKey();
        return key != null ? key.intValue() : 0;
    }

    public void insertPurchaseOrderItem(
            int poId,
            int productId,
            String uom,
            int quantity,
            BigDecimal unitPrice,
            BigDecimal amount
    ) {
        String sql = "INSERT INTO purchase_order_items (po_id, product_id, uom, quantity, unit_price, amount) " +
                     "VALUES (?, ?, ?, ?, ?, ?)";
        jdbcTemplate.update(sql, poId, productId, uom, quantity, unitPrice, amount);
    }

    public Optional<PurchaseOrderResponse> findPurchaseOrderByNumber(String poNumber) {
        String headerSql = "SELECT po.po_id, po.po_number, po.po_date, po.supplier_id, s.supplier_name, " +
                           "po.supplier_address, po.expected_delivery_date, po.remarks, po.grand_total, " +
                           "po.email_id, po.mobile_number " +
                           "FROM purchase_orders po " +
                           "JOIN suppliers s ON po.supplier_id = s.supplier_id " +
                           "WHERE po.po_number = ?";

        List<PurchaseOrderResponse> headers = jdbcTemplate.query(headerSql, (rs, rowNum) -> {
            PurchaseOrderResponse res = new PurchaseOrderResponse();
            res.setPoId(rs.getInt("po_id"));
            res.setPoNumber(rs.getString("po_number"));
            res.setPoDate(rs.getDate("po_date").toString());
            res.setSupplierId(rs.getInt("supplier_id"));
            res.setSupplierName(rs.getString("supplier_name"));
            res.setSupplierAddress(rs.getString("supplier_address"));
            res.setExpectedDeliveryDate(rs.getDate("expected_delivery_date").toString());
            res.setRemarks(rs.getString("remarks"));
            res.setGrandTotal(rs.getBigDecimal("grand_total"));
            res.setEmailId(rs.getString("email_id"));
            res.setMobileNumber(rs.getString("mobile_number"));
            return res;
        }, poNumber);

        if (headers.isEmpty()) {
            return Optional.empty();
        }

        PurchaseOrderResponse order = headers.get(0);

        String itemsSql = "SELECT poi.product_id, p.product_code, p.product_name, poi.uom, " +
                          "poi.quantity, poi.unit_price, poi.amount " +
                          "FROM purchase_order_items poi " +
                          "JOIN products p ON poi.product_id = p.product_id " +
                          "WHERE poi.po_id = ? " +
                          "ORDER BY poi.item_id";

        List<PurchaseOrderItemResponse> items = jdbcTemplate.query(itemsSql, (rs, rowNum) -> {
            PurchaseOrderItemResponse item = new PurchaseOrderItemResponse();
            item.setProductId(rs.getInt("product_id"));
            item.setProductCode(rs.getString("product_code"));
            item.setProductName(rs.getString("product_name"));
            item.setUom(rs.getString("uom"));
            item.setQuantity(rs.getInt("quantity"));
            item.setUnitPrice(rs.getBigDecimal("unit_price"));
            item.setAmount(rs.getBigDecimal("amount"));
            return item;
        }, order.getPoId());

        order.setItems(items);
        return Optional.of(order);
    }
}
