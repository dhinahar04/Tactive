package com.example.po.controller;

import com.example.po.model.Product;
import com.example.po.model.PurchaseOrderRequest;
import com.example.po.model.PurchaseOrderResponse;
import com.example.po.model.Supplier;
import com.example.po.service.PurchaseOrderService;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.CrossOrigin;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api")
@CrossOrigin(origins = "*")
public class PurchaseOrderController {

    private final PurchaseOrderService service;

    public PurchaseOrderController(PurchaseOrderService service) {
        this.service = service;
    }

    @GetMapping("/suppliers/active")
    public List<Supplier> getActiveSuppliers() {
        return service.getActiveSuppliers();
    }

    @GetMapping("/products/active")
    public List<Product> getActiveProducts() {
        return service.getActiveProducts();
    }

    @GetMapping("/purchase-orders/next-number")
    public Map<String, String> getNextPoNumber() {
        return Map.of("poNumber", service.getNextPoNumber());
    }

    @PostMapping("/purchase-orders")
    public ResponseEntity<PurchaseOrderResponse> createPurchaseOrder(@RequestBody PurchaseOrderRequest request) {
        PurchaseOrderResponse created = service.createPurchaseOrder(request);
        return ResponseEntity.status(HttpStatus.CREATED).body(created);
    }

    @GetMapping("/purchase-orders/{poNumber}")
    public PurchaseOrderResponse getPurchaseOrder(@PathVariable String poNumber) {
        return service.getPurchaseOrderByNumber(poNumber);
    }

    @ExceptionHandler(IllegalArgumentException.class)
    public ResponseEntity<Map<String, String>> handleValidationError(IllegalArgumentException ex) {
        return ResponseEntity.badRequest().body(Map.of("message", ex.getMessage()));
    }
}
