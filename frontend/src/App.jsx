import React, { useEffect, useRef, useState } from "react";
import PrintView from "./PrintView";
import "./App.css";

const API_BASE = "http://localhost:8080/api";

function getTodayDateString() {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function createEmptyRow() {
  return {
    productId: "",
    uom: "",
    quantity: "",
    unitPrice: "",
    amount: "0.00",
  };
}

export default function App() {
  const today = getTodayDateString();

  const [poNumber, setPoNumber] = useState("PO-0001");
  const [poDate, setPoDate] = useState(today);
  const [suppliers, setSuppliers] = useState([]);
  const [products, setProducts] = useState([]);

  const [supplierId, setSupplierId] = useState("");
  const [supplierAddress, setSupplierAddress] = useState("");
  const [expectedDeliveryDate, setExpectedDeliveryDate] = useState(today);
  const [emailId, setEmailId] = useState("");
  const [mobileNumber, setMobileNumber] = useState("");
  const [remarks, setRemarks] = useState("");

  const [rows, setRows] = useState([createEmptyRow()]);
  const [errorMessage, setErrorMessage] = useState("");
  const [saving, setSaving] = useState(false);

  const [savedOrder, setSavedOrder] = useState(null);
  const [showPrintView, setShowPrintView] = useState(false);

  const printDialogRef = useRef(null);

  async function loadInitialData() {
    try {
      const [supRes, prodRes, numRes] = await Promise.all([
        fetch(`${API_BASE}/suppliers/active`),
        fetch(`${API_BASE}/products/active`),
        fetch(`${API_BASE}/purchase-orders/next-number`),
      ]);

      if (!supRes.ok || !prodRes.ok || !numRes.ok) {
        throw new Error("Could not load data from server.");
      }

      const supData = await supRes.json();
      const prodData = await prodRes.json();
      const numData = await numRes.json();

      setSuppliers(supData);
      setProducts(prodData);
      setPoNumber(numData.poNumber);
    } catch (err) {
      setErrorMessage("Failed to connect to backend. Make sure Spring Boot is running on port 8080.");
    }
  }

  useEffect(() => {
    loadInitialData();
  }, []);

  function handleSupplierChange(e) {
    const selectedId = e.target.value;
    setSupplierId(selectedId);
    const found = suppliers.find((s) => String(s.supplierId) === selectedId);
    setSupplierAddress(found ? found.address : "");
  }

  function handleProductChange(index, selectedProductId) {
    const found = products.find((p) => String(p.productId) === selectedProductId);
    const updated = rows.map((row, i) => {
      if (i !== index) return row;
      if (!found) {
        return createEmptyRow();
      }
      const qty = row.quantity ? Number(row.quantity) : 1;
      const price = Number(found.unitPrice);
      const amount = (qty * price).toFixed(2);
      return {
        productId: selectedProductId,
        uom: found.uom,
        quantity: row.quantity || "1",
        unitPrice: price.toFixed(2),
        amount,
      };
    });
    setRows(updated);
  }

  function handleQuantityChange(index, value) {
    const updated = rows.map((row, i) => {
      if (i !== index) return row;
      const qty = Number(value);
      const price = Number(row.unitPrice);
      const valid = qty > 0 && Number.isInteger(qty) && price > 0;
      return {
        ...row,
        quantity: value,
        amount: valid ? (qty * price).toFixed(2) : "0.00",
      };
    });
    setRows(updated);
  }

  function handlePriceChange(index, value) {
    const updated = rows.map((row, i) => {
      if (i !== index) return row;
      const qty = Number(row.quantity);
      const price = Number(value);
      const valid = qty > 0 && Number.isInteger(qty) && price > 0;
      return {
        ...row,
        unitPrice: value,
        amount: valid ? (qty * price).toFixed(2) : "0.00",
      };
    });
    setRows(updated);
  }

  function addRow() {
    setRows([...rows, createEmptyRow()]);
  }

  function removeRow(index) {
    if (rows.length === 1) return;
    setRows(rows.filter((_, i) => i !== index));
  }

  function calculateGrandTotal() {
    const total = rows.reduce((sum, row) => sum + Number(row.amount || 0), 0);
    return total.toFixed(2);
  }

  function validateForm() {
    if (poDate !== today) {
      return `PO Date must be today's date (${today}).`;
    }
    if (!supplierId) {
      return "Please select a Supplier.";
    }
    if (!expectedDeliveryDate) {
      return "Please select an Expected Delivery Date.";
    }
    if (expectedDeliveryDate < poDate) {
      return "Expected Delivery Date cannot be earlier than PO Date.";
    }
    if (remarks.length > 250) {
      return "Remarks cannot exceed 250 characters.";
    }
    if (rows.length === 0) {
      return "At least one product line is required.";
    }

    const seenProducts = new Set();
    for (let i = 0; i < rows.length; i++) {
      const row = rows[i];
      const rowNum = i + 1;

      if (!row.productId) {
        return `Row ${rowNum}: Please select a product.`;
      }
      if (seenProducts.has(row.productId)) {
        return `Row ${rowNum}: Duplicate product selected. Each product can only be selected once.`;
      }
      seenProducts.add(row.productId);

      const qty = Number(row.quantity);
      if (!row.quantity || !Number.isInteger(qty) || qty <= 0) {
        return `Row ${rowNum}: Quantity must be a positive whole number.`;
      }

      const priceText = String(row.unitPrice).trim();
      const price = Number(priceText);
      if (!priceText || Number.isNaN(price) || price <= 0) {
        return `Row ${rowNum}: Unit Price must be greater than zero.`;
      }
      if (!/^\d+(\.\d{1,2})?$/.test(priceText)) {
        return `Row ${rowNum}: Unit Price can have at most 2 decimal places.`;
      }
    }

    return "";
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setErrorMessage("");

    const validationError = validateForm();
    if (validationError) {
      setErrorMessage(validationError);
      return;
    }

    const payload = {
      poDate,
      supplierId: Number(supplierId),
      expectedDeliveryDate,
      remarks: remarks.trim() || null,
      emailId: emailId.trim() || null,
      mobileNumber: mobileNumber.trim() || null,
      items: rows.map((row) => ({
        productId: Number(row.productId),
        quantity: Number(row.quantity),
        unitPrice: Number(row.unitPrice),
      })),
    };

    setSaving(true);
    try {
      const res = await fetch(`${API_BASE}/purchase-orders`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = await res.json();
      if (!res.ok) {
        setErrorMessage(data.message || "Failed to save Purchase Order.");
        return;
      }

      setSavedOrder(data);
      if (printDialogRef.current) {
        printDialogRef.current.showModal();
      }
    } catch (err) {
      setErrorMessage("Network error while saving Purchase Order.");
    } finally {
      setSaving(false);
    }
  }

  function resetForm() {
    setSupplierId("");
    setSupplierAddress("");
    setExpectedDeliveryDate(today);
    setEmailId("");
    setMobileNumber("");
    setRemarks("");
    setRows([createEmptyRow()]);
    setErrorMessage("");
    setShowPrintView(false);
    setSavedOrder(null);
    loadInitialData();
  }

  function handlePrintYes() {
    if (printDialogRef.current) {
      printDialogRef.current.close();
    }
    setShowPrintView(true);
    setTimeout(() => {
      window.print();
    }, 150);
  }

  function handlePrintNo() {
    if (printDialogRef.current) {
      printDialogRef.current.close();
    }
    resetForm();
  }

  if (showPrintView && savedOrder) {
    return <PrintView order={savedOrder} onBack={resetForm} />;
  }

  return (
    <div className="container">
      <header className="page-header">
        <h1>Purchase Order Entry</h1>
        <p>Create and save a Purchase Order using active suppliers and products.</p>
      </header>

      {errorMessage && (
        <div className="error-banner" role="alert">
          {errorMessage}
        </div>
      )}

      <form onSubmit={handleSubmit} className="po-form" noValidate>
        <section className="card">
          <h2>Order Details</h2>
          <div className="form-grid">
            <div className="form-group">
              <label htmlFor="poNumber">PO Number</label>
              <input id="poNumber" type="text" value={poNumber} readOnly className="readonly" />
            </div>

            <div className="form-group">
              <label htmlFor="poDate">PO Date *</label>
              <input
                id="poDate"
                type="date"
                value={poDate}
                min={today}
                max={today}
                onChange={(e) => setPoDate(e.target.value)}
                required
              />
            </div>

            <div className="form-group">
              <label htmlFor="supplierId">Supplier *</label>
              <select
                id="supplierId"
                value={supplierId}
                onChange={handleSupplierChange}
                required
              >
                <option value="">-- Select Active Supplier --</option>
                {suppliers.map((s) => (
                  <option key={s.supplierId} value={s.supplierId}>
                    {s.supplierCode} - {s.supplierName}
                  </option>
                ))}
              </select>
            </div>

            <div className="form-group">
              <label htmlFor="expectedDeliveryDate">Expected Delivery Date *</label>
              <input
                id="expectedDeliveryDate"
                type="date"
                value={expectedDeliveryDate}
                min={poDate}
                onChange={(e) => setExpectedDeliveryDate(e.target.value)}
                required
              />
            </div>

            <div className="form-group full-width">
              <label htmlFor="supplierAddress">Supplier Address</label>
              <textarea
                id="supplierAddress"
                rows="2"
                value={supplierAddress}
                readOnly
                className="readonly"
                placeholder="Auto-filled when supplier is selected"
              />
            </div>

            <div className="form-group">
              <label htmlFor="emailId">Email ID (Optional)</label>
              <input
                id="emailId"
                type="email"
                value={emailId}
                onChange={(e) => setEmailId(e.target.value)}
                placeholder="supplier@example.com"
              />
            </div>

            <div className="form-group">
              <label htmlFor="mobileNumber">Mobile Number (Optional)</label>
              <input
                id="mobileNumber"
                type="tel"
                value={mobileNumber}
                onChange={(e) => setMobileNumber(e.target.value)}
                placeholder="9876543210"
              />
            </div>

            <div className="form-group full-width">
              <label htmlFor="remarks">
                Remarks (Optional, {remarks.length}/250)
              </label>
              <textarea
                id="remarks"
                rows="2"
                maxLength={250}
                value={remarks}
                onChange={(e) => setRemarks(e.target.value)}
                placeholder="Enter any remarks (max 250 characters)"
              />
            </div>
          </div>
        </section>

        <section className="card">
          <div className="section-header">
            <h2>Product Items</h2>
            <button type="button" className="btn btn-secondary" onClick={addRow}>
              + Add Product
            </button>
          </div>

          <div className="table-wrapper">
            <table className="items-table">
              <thead>
                <tr>
                  <th>Product *</th>
                  <th>UOM</th>
                  <th>Quantity *</th>
                  <th>Unit Price *</th>
                  <th>Amount</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((row, index) => (
                  <tr key={index}>
                    <td>
                      <select
                        aria-label={`Product row ${index + 1}`}
                        value={row.productId}
                        onChange={(e) => handleProductChange(index, e.target.value)}
                      >
                        <option value="">-- Select Product --</option>
                        {products.map((p) => (
                          <option key={p.productId} value={p.productId}>
                            {p.productCode} - {p.productName}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td>
                      <input
                        type="text"
                        value={row.uom}
                        readOnly
                        className="readonly small-input"
                        aria-label={`UOM row ${index + 1}`}
                      />
                    </td>
                    <td>
                      <input
                        type="number"
                        min="1"
                        step="1"
                        value={row.quantity}
                        onChange={(e) => handleQuantityChange(index, e.target.value)}
                        className="small-input"
                        aria-label={`Quantity row ${index + 1}`}
                      />
                    </td>
                    <td>
                      <input
                        type="number"
                        min="0.01"
                        step="0.01"
                        value={row.unitPrice}
                        onChange={(e) => handlePriceChange(index, e.target.value)}
                        className="small-input"
                        aria-label={`Unit Price row ${index + 1}`}
                      />
                    </td>
                    <td>
                      <input
                        type="text"
                        value={row.amount}
                        readOnly
                        className="readonly small-input text-right"
                        aria-label={`Amount row ${index + 1}`}
                      />
                    </td>
                    <td>
                      <button
                        type="button"
                        className="btn btn-danger"
                        onClick={() => removeRow(index)}
                        disabled={rows.length === 1}
                      >
                        Remove
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="grand-total-bar">
            <span>Grand Total:</span>
            <strong>{calculateGrandTotal()}</strong>
          </div>
        </section>

        <div className="form-actions">
          <button type="button" className="btn btn-secondary" onClick={resetForm}>
            Reset
          </button>
          <button type="submit" className="btn btn-primary" disabled={saving}>
            {saving ? "Saving..." : "Save Purchase Order"}
          </button>
        </div>
      </form>

      <dialog ref={printDialogRef} className="confirm-dialog">
        <h3>Purchase Order Saved</h3>
        <p>
          Order <strong>{savedOrder?.poNumber}</strong> has been saved successfully.
        </p>
        <p>Do you want to print the Purchase Order?</p>
        <div className="dialog-actions">
          <button type="button" className="btn btn-secondary" onClick={handlePrintNo}>
            No
          </button>
          <button type="button" className="btn btn-primary" onClick={handlePrintYes}>
            Yes, Print
          </button>
        </div>
      </dialog>
    </div>
  );
}
