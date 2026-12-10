const { launchBrowser } = require('./puppeteerConfig');

async function generateInvoicePDF(data) {
  let browser;
  try {
    browser = await launchBrowser();
    const page = await browser.newPage();

    const htmlContent = generateInvoiceHTML(data);

    await page.setContent(htmlContent, {
      waitUntil: 'networkidle0'
    });

    const pdf = await page.pdf({
      format: 'A4',
      margin: {
        top: '20px',
        right: '20px',
        bottom: '20px',
        left: '20px'
      },
      printBackground: true
    });

    await browser.close();
    return pdf;
  } catch (error) {
    if (browser) {
      try {
        await browser.close();
      } catch (closeError) {
        console.error('Error closing browser:', closeError);
      }
    }
    console.error('PDF generation error:', error);
    throw error;
  }
}

function generateInvoiceHTML(data) {
  const discount = data.discount || 0;
  const taxableValue = Math.max(0, (data.totalAmount || 0) - discount);
  const isTaxApplied = data.applyTax === 'yes' || data.applyTax === true;
  const taxAmount = isTaxApplied ? taxableValue * 0.18 : 0;
  const grandTotal = taxableValue + taxAmount;

  const formatDate = (dateString) => {
    if (!dateString) return '';
    const date = new Date(dateString);
    return date.toLocaleDateString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric'
    });
  };

  const formatCurrency = (amount) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    }).format(amount).replace('₹', '₹ ');
  };

  return `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="UTF-8">
      <title>Invoice - ${data.invoiceNumber}</title>
      <style>
        @page {
          size: A4;
          margin: 0;
        }
        body {
          font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
          font-size: 12px;
          line-height: 1.5;
          color: #333;
          padding: 0;
          margin: 0;
          background-color: #f9f9f9;
        }
        .container {
          width: 100%;
          max-width: 100%;
          margin: 0 auto;
          padding: 20px;
          box-sizing: border-box;
          background-color: white;
          box-shadow: 0 0 10px rgba(0,0,0,0.1);
        }
        .header {
          display: flex;
          justify-content: space-between;
          align-items: flex-start;
          margin-bottom: 20px;
          border-bottom: 2px solid #333;
          padding-bottom: 20px;
        }
        .company-info {
          flex: 1;
        }
        .company-logo {
          max-height: 80px;
          margin-right: 20px;
        }
        .company-name {
          font-size: 20px;
          font-weight: bold;
          margin-bottom: 5px;
          color: #222;
        }
        .company-address {
          margin-bottom: 5px;
          color: #555;
        }
        .contact-info {
          color: #555;
        }
        .document-info {
          text-align: right;
          flex: 0 0 250px;
        }
        .document-title {
          font-size: 24px;
          font-weight: bold;
          margin-bottom: 10px;
          color: #333;
        }
        .document-details {
          background-color: #f0f0f0;
          padding: 10px;
          border-radius: 4px;
        }
        .billing-shipping {
          display: flex;
          justify-content: space-between;
          margin-bottom: 20px;
          gap: 20px;
        }
        .billing-box, .shipping-box {
          flex: 1;
          border: 1px solid #ddd;
          padding: 15px;
          border-radius: 4px;
          background-color: #fafafa;
        }
        .box-title {
          font-weight: bold;
          margin-bottom: 10px;
          color: #333;
          border-bottom: 1px solid #ddd;
          padding-bottom: 5px;
        }
        .items-table {
          width: 100%;
          border-collapse: collapse;
          margin-bottom: 20px;
          table-layout: fixed;
        }
        .items-table th {
          background-color: #333;
          color: white;
          padding: 10px;
          text-align: center;
          border: 1px solid #444;
          font-weight: bold;
          white-space: nowrap;
        }
        .items-table td {
          padding: 8px 10px;
          border: 1px solid #ddd;
          vertical-align: top;
        }
        .items-table tr:nth-child(even) {
          background-color: #f9f9f9;
        }
        .items-table tr:hover {
          background-color: #f0f0f0;
        }
        .totals-section {
          display: flex;
          justify-content: flex-end;
          margin-bottom: 20px;
        }
        .totals {
          width: 300px;
          border: 1px solid #ddd;
          padding: 15px;
          border-radius: 4px;
          background-color: #fafafa;
        }
        .totals-row {
          display: flex;
          justify-content: space-between;
          margin-bottom: 8px;
        }
        .tax-breakdown {
          margin-top: 10px;
          padding-top: 10px;
          border-top: 1px dashed #ccc;
        }
        .grand-total {
          font-weight: bold;
          font-size: 14px;
          border-top: 2px solid #333;
          padding-top: 8px;
          margin-top: 8px;
        }
        .amount-in-words {
          padding: 10px;
          background-color: #f5f5f5;
          border: 1px solid #ddd;
          border-radius: 4px;
          margin-bottom: 20px;
          font-style: italic;
        }
        .bank-details {
          margin-bottom: 20px;
          padding: 15px;
          background-color: #f5f5f5;
          border: 1px solid #ddd;
          border-radius: 4px;
        }
        .section-title {
          font-weight: bold;
          font-size: 14px;
          margin-bottom: 10px;
          color: #333;
          border-bottom: 1px solid #ddd;
          padding-bottom: 5px;
        }
        .terms {
          margin-bottom: 30px;
          padding: 15px;
          background-color: #f5f5f5;
          border: 1px solid #ddd;
          border-radius: 4px;
        }
        .terms ul {
          margin: 0;
          padding-left: 20px;
        }
        .terms li {
          margin-bottom: 5px;
        }
        .signature {
          margin-top: 40px;
          display: flex;
          justify-content: space-between;
          align-items: flex-end;
        }
        .signature-box {
          position: relative;
          text-align: right;
          width: 250px;
        }
        .signature-line {
          border-top: 1px solid #333;
          width: 200px;
          display: inline-block;
          margin-bottom: 5px;
        }
        .stamp-image {
          position: absolute;
          right: 0;
          top: -20px;
          height: 120px;
          opacity: 0.8;
          z-index: 1;
        }
        .signature-image {
          height: 100px;
          position: relative;
          z-index: 2;
        }
        .thank-you {
          text-align: center;
          margin-top: 100px;
          font-size: 18px;
          color: #555;
        }
        .footer {
          margin-top: 30px;
          padding-top: 10px;
          border-top: 1px solid #ddd;
          text-align: center;
          font-size: 10px;
          color: #777;
        }
        .page-break {
          page-break-after: always;
        }
        .bold-text {
          font-weight: bold;
        }
        .terms ul {
        margin: 0;
        padding-left: 20px;
        list-style-type: decimal;
        }
        .terms li {
        margin-bottom: 5px;
        display: list-item;
        }
        .items-table td {
        white-space: pre-wrap;
        word-wrap: break-word;
        }
        .reference-details {
          margin-bottom: 15px;
          display: grid;
          grid-template-columns: repeat(3, 1fr);
          gap: 10px;
        }
        .reference-item {
          padding: 5px;
        }
        .reference-label {
          font-weight: bold;
        }
      </style>
    </head>
    <body>
      <div class="container">
        <!-- Header Section -->
        <div class="header">
          <div class="company-info">
            ${data.billedFrom.companyLogo ? 
              `<img src="data:image/png;base64,${data.billedFrom.companyLogo}" class="company-logo">` : ''}
            <div class="company-name">${data.billedFrom.companyName || 'N/A'}</div>
            <div class="company-address">${(data.billedFrom.companyAddress || 'N/A').replace(/\n/g, '<br>')}</div>
            <div class="contact-info">
              <div>Email: ${data.billedFrom.email || 'N/A'}</div>
              <div>Phone: ${data.billedFrom.contact || 'N/A'}</div>
              <div>${data.billedFrom.registrationType || 'Reg. Type'}: ${data.billedFrom.registrationNumber || 'N/A'}</div>
              <div>MSME/Udyam Reg. No.: ${data.billedFrom.msmeUdyamRegNo || 'N/A'}</div>
            </div>
          </div>
          
          <div class="document-info">
            <div class="document-title">${data.invoiceType || 'TAX INVOICE'}</div>
            <div class="document-details">
              <div><strong>Invoice No:</strong> ${data.invoiceNumber}</div>
              <div><strong>Date:</strong> ${formatDate(data.invoiceDate)}</div>
            </div>
          </div>
        </div>


        ${data.invoiceName ? `
          <div style="margin-bottom: 20px; font-weight: bold; font-size: 14px;">
            Subject: ${data.invoiceName}
          </div>
        ` : ''}

        <!-- PO and Shipping Details Boxes -->
        <div style="display: flex; justify-content: space-between; margin-bottom: 20px; gap: 20px;">
          <!-- PO Details Box -->
          <div style="flex: 1; border: 1px solid #ddd; padding: 15px; border-radius: 4px; background-color: #fafafa;">
            <div class="box-title">PO DETAILS</div>
            <div style="margin-bottom: 5px;">
              <span style="font-weight: bold;">PO Number:</span> ${data.poNumber || 'N/A'}
            </div>
            <div style="margin-bottom: 5px;">
              <span style="font-weight: bold;">PO Date:</span> ${formatDate(data.poDate) || 'N/A'}
            </div>
            <div style="margin-bottom: 5px;">
              <span style="font-weight: bold;">Vendor Code:</span> ${data.vendorCode || 'N/A'}
            </div>
            <div style="margin-bottom: 5px;">
              <span style="font-weight: bold;">Reference No:</span> ${data.referenceNumber || 'N/A'}
            </div>
          </div>
          
          <!-- Shipping Details Box -->
          <div style="flex: 1; border: 1px solid #ddd; padding: 15px; border-radius: 4px; background-color: #fafafa;">
            <div class="box-title">SHIPPING DETAILS</div>
            <div style="margin-bottom: 5px;">
              <span style="font-weight: bold;">Challan No:</span> ${data.challanNo || 'N/A'}
            </div>
            <div style="margin-bottom: 5px;">
              <span style="font-weight: bold;">Challan Date:</span> ${formatDate(data.challanDate) || 'N/A'}
            </div>
            <div style="margin-bottom: 5px;">
              <span style="font-weight: bold;">Vehicle No:</span> ${data.vehicleNumber || 'N/A'}
            </div>
            <div style="margin-bottom: 5px;">
              <span style="font-weight: bold;">Transporter:</span> ${data.transporterName || 'N/A'}
            </div>
            <div style="margin-bottom: 5px;">
              <span style="font-weight: bold;">E-Way Bill No:</span> ${data.ewayBillNo || 'N/A'}
            </div>
          </div>
        </div>

        <!-- Billing and Shipping -->
        <div class="billing-shipping">
          <div class="billing-box">
            <div class="box-title">BILLED TO:</div>
            <div class="bold-text">${data.billedTo.organizationName || 'N/A'}</div>
            <div>${(data.billedTo.address || 'N/A').replace(/, /g, '<br>')}</div>
            <div class="bold-text">${(data.billedTo.documentType || 'GST') + ' No: ' + (data.billedTo.gstin || 'N/A')}</div>
            <div>State: ${(data.billedTo.state || 'N/A')} (Code: ${(data.billedTo.stateCode || 'N/A')})</div>
          </div>
          <div class="shipping-box">
            <div class="box-title">SHIPPED TO:</div>
            <div class="bold-text">${data.shippedTo.organizationName || 'N/A'}</div>
            <div>${(data.shippedTo.address || 'N/A').replace(/, /g, '<br>')}</div>
            <div class="bold-text">${(data.shippedTo.documentType || 'GST') + ' No: ' + (data.shippedTo.gstin || 'N/A')}</div>
            <div>State: ${(data.shippedTo.state || 'N/A')} (Code: ${(data.shippedTo.stateCode || 'N/A')})</div>
          </div>
        </div>

        <!-- Items Table -->
        <div class="section-title">ITEM DETAILS</div>
        <table class="items-table">
          <thead>
            <tr>
              <th style="width: 5%;">Sr No</th>
              <th style="width: 45%;">Description</th>
              <th style="width: 8%;">Item No</th>
              <th style="width: 10%;">HSN/SAC</th>
              <th style="width: 8%;">Qty</th>
              <th style="width: 7%;">Unit</th>
              <th style="width: 15%;">Rate (₹)</th>
              <th style="width: 15%;">Amount (₹)</th>
            </tr>
          </thead>
          <tbody>
            ${data.items.map((item, index) => `
              <tr>
                <td style="text-align: center;">#${index + 1}</td>
                <td style="white-space: pre-wrap;">${item.description || 'N/A'}</td>
                <td style="text-align: center;">${item.itemNumber || 'N/A'}</td>
                <td style="text-align: center;">${item.hsnSacCode || 'N/A'}</td>
                <td style="text-align: center;">${item.quantity}</td>
                <td style="text-align: center;">${item.unit || 'Nos'}</td>
                <td style="text-align: right;">₹${formatCurrency(item.rate).replace('₹ ', '')}</td>
                <td style="text-align: right;">₹${formatCurrency(item.amount).replace('₹ ', '')}</td>
              </tr>
            `).join('')}
          </tbody>
        </table>

        <!-- Totals Section -->
        <div class="totals-section">
          <div class="totals">
            <div class="totals-row">
              <div>Subtotal:</div>
              <div>₹${formatCurrency(data.totalAmount).replace('₹ ', '')}</div>
            </div>

            ${discount > 0 ? `
            <div class="totals-row" style="color: #d32f2f; font-weight: bold;">
              <div>Discount:</div>
              <div>- ₹${formatCurrency(discount).replace('₹ ', '')}</div>
            </div>
            <div class="totals-row" style="font-weight: bold; border-top: 1px dashed #ccc; padding-top: 4px; margin-top: 4px;">
              <div>Total Taxable Value:</div>
              <div>₹${formatCurrency(taxableValue).replace('₹ ', '')}</div>
            </div>
            ` : ''}
            
            <div class="tax-breakdown">
              <div style="font-weight: bold; margin-bottom: 5px;">GST Breakdown:</div>
              ${data.taxType === 'IGST' ? `
                <div class="totals-row">
                  <div>IGST @ 18%:</div>
                  <div>₹${formatCurrency(taxAmount).replace('₹ ', '')}</div>
                </div>
              ` : `
                <div class="totals-row">
                  <div>CGST @ 9%:</div>
                  <div>₹${formatCurrency(taxAmount / 2).replace('₹ ', '')}</div>
                </div>
                <div class="totals-row">
                  <div>SGST @ 9%:</div>
                  <div>₹${formatCurrency(taxAmount / 2).replace('₹ ', '')}</div>
                </div>
              `}
              <div class="totals-row">
                <div>Total Tax:</div>
                <div>₹${formatCurrency(taxAmount).replace('₹ ', '')}</div>
              </div>
            </div>
            
            <div class="totals-row grand-total">
              <div>Grand Total:</div>
              <div>₹${formatCurrency(grandTotal).replace('₹ ', '')}</div>
            </div>
          </div>
        </div>

        <!-- Amount in Words -->
        <div class="amount-in-words">
          <strong>Amount in Words:</strong> ${numberToWords(grandTotal)} Rupees Only
        </div>

        <!-- Bank Details -->
        <div class="bank-details">
          <div class="section-title">BANK DETAILS</div>
          <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 10px;">
            <div><strong>Bank Name:</strong> ${data.billedFrom.bankName || 'N/A'}</div>
            <div><strong>Branch:</strong> ${data.billedFrom.bankBranch || 'N/A'}</div>
            <div><strong>Account Number:</strong> ${data.billedFrom.accountNumber || 'N/A'}</div>
            <div><strong>Account Type:</strong> ${data.billedFrom.accountType || 'N/A'}</div>
            <div><strong>IFSC Code:</strong> ${data.billedFrom.ifscCode || 'N/A'}</div>
          </div>
        </div>

        <!-- Payment Instructions -->
        ${data.paymentInstructions ? `
        <div class="terms">
          <div class="section-title">PAYMENT INSTRUCTIONS</div>
          <div>${data.paymentInstructions.replace(/\n/g, '<br>')}</div>
        </div>
        ` : ''}

        <!-- Terms & Conditions -->
        ${data.termsAndConditions ? `
        <div class="terms">
          <div class="section-title">TERMS & CONDITIONS</div>
          <div>${data.termsAndConditions.replace(/\n/g, '<br>')}</div>
        </div>
        ` : ''}

        <!-- Signature Section -->
        <div class="signature">
          <div>For ${data.billedFrom.companyName}</div>
          <div class="signature-box">
            ${data.billedFrom.stampImage ? 
              `<img src="data:image/png;base64,${data.billedFrom.stampImage}" class="stamp-image">` : ''}
            ${data.billedFrom.signatoryImage ? 
              `<img src="data:image/png;base64,${data.billedFrom.signatoryImage}" class="signature-image">` : ''}
            <div class="signature-line"></div>
            <div style="font-weight: bold;">Authorized Signatory</div>
          </div>
        </div>

        <!-- Footer -->
        <div class="footer">
          This is a computer generated document and does not require a physical signature.
        </div>

        <!-- Thank You Page -->
        <div class="page-break"></div>
        <div class="thank-you">
          <h2>Thank you for your business!</h2>
          <p>We appreciate your trust in our services.</p>
          ${data.billedFrom.companyLogo ? 
            `<img src="data:image/png;base64,${data.billedFrom.companyLogo}" style="height: 60px; margin-top: 20px;">` : ''}
        </div>
      </div>
    </body>
    </html>
  `;
}

function numberToWords(num) {
  const single = ['', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine'];
  const double = ['Ten', 'Eleven', 'Twelve', 'Thirteen', 'Fourteen', 'Fifteen', 'Sixteen', 'Seventeen', 'Eighteen', 'Nineteen'];
  const tens = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety'];

  const getTwoDigitWords = (n) => {
    if (n < 10) return single[n];
    if (n < 20) return double[n - 10];
    return tens[Math.floor(n / 10)] + (n % 10 !== 0 ? ' ' + single[n % 10] : '');
  };

  const getThreeDigitWords = (n) => {
    let words = '';
    const hundred = Math.floor(n / 100);
    const rest = n % 100;
    if (hundred > 0) {
      words += single[hundred] + ' Hundred';
      if (rest > 0) words += ' and ';
    }
    if (rest > 0) {
      words += getTwoDigitWords(rest);
    }
    return words;
  };

  if (typeof num !== 'number' || isNaN(num)) return 'Invalid number';

  const rupees = Math.floor(num);
  const paise = Math.round((num - rupees) * 100);

  if (rupees === 0 && paise === 0) return 'Zero';

  const denominations = [
    { name: 'Crore',    value: 10000000 },
    { name: 'Lakh',     value: 100000 },
    { name: 'Thousand', value: 1000 },
    { name: 'Hundred',  value: 100 }
  ];

  let result = '';
  let remainder = rupees;

  for (let { name, value } of denominations) {
    if (remainder >= value) {
      const count = Math.floor(remainder / value);
      remainder = remainder % value;

      if (value === 100) {
        result += single[count] + ' ' + name;
      } else {
        result += getTwoDigitWords(count) + ' ' + name;
      }

      result += ' ';
    }
  }

  if (remainder > 0) {
    result += getTwoDigitWords(remainder) + ' ';
  }

  result = result.trim();

  if (paise > 0) {
    result += ` and ${getTwoDigitWords(paise)} Paise`;
  }

  return result;
}

module.exports = { generateInvoicePDF };