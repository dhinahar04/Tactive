package com.example.po.service;

import com.example.po.model.Product;
import com.example.po.model.PurchaseOrderItemRequest;
import com.example.po.model.PurchaseOrderRequest;
import com.example.po.model.PurchaseOrderResponse;
import com.example.po.model.Supplier;
import com.example.po.repository.PurchaseOrderRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.sql.Date;
import java.time.LocalDate;
import java.util.HashSet;
import java.util.List;
import java.util.Set;

@Service
public class PurchaseOrderService {

    private final PurchaseOrderRepository repository;

    public PurchaseOrderService(PurchaseOrderRepository repository) {
        this.repository = repository;
    }

    public List<Supplier> getActiveSuppliers() {
        return repository.findActiveSuppliers();
    }

    public List<Product> getActiveProducts() {
        return repository.findActiveProducts();
    }

    public String getNextPoNumber() {
        return repository.getNextPoNumber();
    }

    public PurchaseOrderResponse getPurchaseOrderByNumber(String poNumber) {
        return repository.findPurchaseOrderByNumber(poNumber)
                .orElseThrow(() -> new IllegalArgumentException("Purchase Order not found: " + poNumber));
    }

    @Transactional
    public PurchaseOrderResponse createPurchaseOrder(PurchaseOrderRequest request) {
        LocalDate today = LocalDate.now();

        if (request.getPoDate() == null || request.getPoDate().isBlank()) {
            throw new IllegalArgumentException("PO Date is required.");
        }
        LocalDate poDate = LocalDate.parse(request.getPoDate());
        if (!poDate.equals(today)) {
            throw new IllegalArgumentException("PO Date must be today's date (" + today + ").");
        }

        if (request.getSupplierId() == null) {
            throw new IllegalArgumentException("Supplier is required.");
        }
        Supplier supplier = repository.findActiveSupplierById(request.getSupplierId())
                .orElseThrow(() -> new IllegalArgumentException("Selected supplier is invalid or inactive."));

        if (request.getExpectedDeliveryDate() == null || request.getExpectedDeliveryDate().isBlank()) {
            throw new IllegalArgumentException("Expected Delivery Date is required.");
        }
        LocalDate expectedDate = LocalDate.parse(request.getExpectedDeliveryDate());
        if (expectedDate.isBefore(poDate)) {
            throw new IllegalArgumentException("Expected Delivery Date cannot be earlier than PO Date.");
        }

        String remarks = request.getRemarks() != null ? request.getRemarks().trim() : null;
        if (remarks != null && remarks.length() > 250) {
            throw new IllegalArgumentException("Remarks cannot exceed 250 characters.");
        }
        if (remarks != null && remarks.isEmpty()) {
            remarks = null;
        }

        if (request.getItems() == null || request.getItems().isEmpty()) {
            throw new IllegalArgumentException("At least one product line is required.");
        }

        Set<Integer> seenProductIds = new HashSet<>();
        BigDecimal grandTotal = BigDecimal.ZERO;

        for (PurchaseOrderItemRequest item : request.getItems()) {
            if (item.getProductId() == null) {
                throw new IllegalArgumentException("Product is required for every row.");
            }
            if (!seenProductIds.add(item.getProductId())) {
                throw new IllegalArgumentException("Duplicate product selected. Each product can only appear once.");
            }

            repository.findActiveProductById(item.getProductId())
                    .orElseThrow(() -> new IllegalArgumentException("Selected product is invalid or inactive."));

            if (item.getQuantity() == null || item.getQuantity() <= 0) {
                throw new IllegalArgumentException("Quantity must be a positive whole number.");
            }

            if (item.getUnitPrice() == null || item.getUnitPrice().compareTo(BigDecimal.ZERO) <= 0) {
                throw new IllegalArgumentException("Unit Price must be greater than zero.");
            }

            if (item.getUnitPrice().stripTrailingZeros().scale() > 2) {
                throw new IllegalArgumentException("Unit Price can have at most 2 decimal places.");
            }

            BigDecimal price = item.getUnitPrice().setScale(2, RoundingMode.HALF_UP);
            BigDecimal amount = price.multiply(BigDecimal.valueOf(item.getQuantity())).setScale(2, RoundingMode.HALF_UP);
            grandTotal = grandTotal.add(amount);
        }

        grandTotal = grandTotal.setScale(2, RoundingMode.HALF_UP);

        String poNumber = repository.getNextPoNumber();
        String emailId = (request.getEmailId() != null && !request.getEmailId().trim().isEmpty())
                ? request.getEmailId().trim()
                : null;
        String mobileNumber = (request.getMobileNumber() != null && !request.getMobileNumber().trim().isEmpty())
                ? request.getMobileNumber().trim()
                : null;

        int poId = repository.insertPurchaseOrder(
                poNumber,
                Date.valueOf(poDate),
                supplier.getSupplierId(),
                supplier.getAddress(),
                Date.valueOf(expectedDate),
                remarks,
                grandTotal,
                emailId,
                mobileNumber
        );

        for (PurchaseOrderItemRequest item : request.getItems()) {
            Product product = repository.findActiveProductById(item.getProductId()).orElseThrow();
            BigDecimal price = item.getUnitPrice().setScale(2, RoundingMode.HALF_UP);
            BigDecimal amount = price.multiply(BigDecimal.valueOf(item.getQuantity())).setScale(2, RoundingMode.HALF_UP);

            repository.insertPurchaseOrderItem(
                    poId,
                    product.getProductId(),
                    product.getUom(),
                    item.getQuantity(),
                    price,
                    amount
            );
        }

        return getPurchaseOrderByNumber(poNumber);
    }
}
