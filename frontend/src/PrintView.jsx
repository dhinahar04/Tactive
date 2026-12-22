import React from "react";

function formatDateForPrint(isoDate) {
  if (!isoDate) return "";
  const parts = isoDate.split("-");
  if (parts.length !== 3) return isoDate;
  return `${parts[2]}-${parts[1]}-${parts[0]}`;
}

export default function PrintView({ order, onBack }) {
  if (!order) return null;

  return (
    <div className="print-page">
      <div className="print-actions no-print">
        <button type="button" className="btn btn-primary" onClick={() => window.print()}>
          Print Now
        </button>
        <button type="button" className="btn btn-secondary" onClick={onBack}>
          Back to New Order
        </button>
      </div>

      <div className="print-sheet">
        <h1 className="print-title">PURCHASE ORDER</h1>

        <div className="print-header-info">
          <p><strong>PO Number :</strong> {order.poNumber}</p>
          <p><strong>PO Date :</strong> {formatDateForPrint(order.poDate)}</p>
          <p><strong>Expected Delivery Date :</strong> {formatDateForPrint(order.expectedDeliveryDate)}</p>
          <p><strong>Mobile Number :</strong> {order.mobileNumber || "______________"}</p>
          <p><strong>Email ID :</strong> {order.emailId || "______________"}</p>
        </div>

        <div className="print-supplier-section">
          <h3>Supplier Details</h3>
          <p><strong>Supplier Id:</strong> {order.supplierId}</p>
          <p><strong>Supplier Name :</strong> {order.supplierName}</p>
          <p><strong>Address :</strong> {order.supplierAddress}</p>
        </div>

        <div className="print-items-section">
          <h3>Item Details</h3>
          <table className="print-table">
            <thead>
              <tr>
                <th>S.No</th>
                <th>Product Code</th>
                <th>Product Name</th>
                <th>UOM</th>
                <th>Qty</th>
                <th>Unit Price</th>
                <th>Amount</th>
              </tr>
            </thead>
            <tbody>
              {order.items.map((item, index) => (
                <tr key={item.productId}>
                  <td>{index + 1}</td>
                  <td>{item.productCode}</td>
                  <td>{item.productName}</td>
                  <td>{item.uom}</td>
                  <td className="text-right">{item.quantity}</td>
                  <td className="text-right">{Number(item.unitPrice).toFixed(2)}</td>
                  <td className="text-right">{Number(item.amount).toFixed(2)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="print-total">
          <strong>Grand Total : {Number(order.grandTotal).toFixed(2)}</strong>
        </div>

        <div className="print-remarks">
          <h3>Remarks</h3>
          <p>{order.remarks || "______________________________"}</p>
        </div>

        <div className="print-signatures">
          <span>Prepared By</span>
          <span>Authorised Signatory</span>
        </div>
      </div>
    </div>
  );
}
