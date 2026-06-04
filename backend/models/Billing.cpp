#include "Billing.h"
#include <ctime>
#include <sstream>
#include <iomanip>
#include <random>
#include <iostream>
Receipt::Receipt() : id(0), patientId(0), appointmentId(0), amount(0.0), 
    taxRate(10.0), subtotal(0.0), taxAmount(0.0), discount(0.0), 
    description(""), dueDate(""), generatedDate(""), status("unpaid"),
    paymentMethod(""), transactionId(""), paymentDate(""),
    patientName(""), patientEmail(""), patientPhone(""), appointmentDate("") {
    receiptNumber = "RCPT-000000";
}

Receipt::Receipt(int id, const std::string& receiptNumber, int patientId, 
                 double amount, const std::string& description, 
                 const std::string& dueDate)
    : id(id), receiptNumber(receiptNumber), patientId(patientId), 
      appointmentId(0), amount(amount), taxRate(10.0), subtotal(0.0), 
      taxAmount(0.0), discount(0.0), description(description), 
      dueDate(dueDate), generatedDate(""), status("unpaid"),
      paymentMethod(""), transactionId(""), paymentDate(""),
      patientName(""), patientEmail(""), patientPhone(""), appointmentDate("") {
    calculateTax();
}

int Receipt::getId() const { return id; }
std::string Receipt::getReceiptNumber() const { return receiptNumber; }
int Receipt::getPatientId() const { return patientId; }
int Receipt::getAppointmentId() const { return appointmentId; }
double Receipt::getAmount() const { return amount; }
double Receipt::getTaxRate() const { return taxRate; }
double Receipt::getSubtotal() const { return subtotal; }
double Receipt::getTaxAmount() const { return taxAmount; }
double Receipt::getDiscount() const { return discount; }
std::string Receipt::getDescription() const { return description; }
std::string Receipt::getDueDate() const { return dueDate; }
std::string Receipt::getGeneratedDate() const { return generatedDate; }
std::string Receipt::getStatus() const { return status; }
std::string Receipt::getPaymentMethod() const { return paymentMethod; }
std::string Receipt::getTransactionId() const { return transactionId; }
std::string Receipt::getPaymentDate() const { return paymentDate; }
std::string Receipt::getPatientName() const { return patientName; }
std::string Receipt::getPatientEmail() const { return patientEmail; }
std::string Receipt::getPatientPhone() const { return patientPhone; }
std::string Receipt::getAppointmentDate() const { return appointmentDate; }

void Receipt::setId(int id) { this->id = id; }
void Receipt::setReceiptNumber(const std::string& receiptNumber) { this->receiptNumber = receiptNumber; }
void Receipt::setPatientId(int patientId) { this->patientId = patientId; }
void Receipt::setAppointmentId(int appointmentId) { this->appointmentId = appointmentId; }
void Receipt::setAmount(double amount) { this->amount = amount; calculateTax(); }
void Receipt::setTaxRate(double taxRate) { this->taxRate = taxRate; calculateTax(); }
void Receipt::setSubtotal(double subtotal) { this->subtotal = subtotal; }
void Receipt::setTaxAmount(double taxAmount) { this->taxAmount = taxAmount; }
void Receipt::setDiscount(double discount) { this->discount = discount; }
void Receipt::setDescription(const std::string& description) { this->description = description; }
void Receipt::setDueDate(const std::string& dueDate) { this->dueDate = dueDate; }
void Receipt::setGeneratedDate(const std::string& generatedDate) { this->generatedDate = generatedDate; }
void Receipt::setStatus(const std::string& status) { this->status = status; }
void Receipt::setPaymentMethod(const std::string& paymentMethod) { this->paymentMethod = paymentMethod; }
void Receipt::setTransactionId(const std::string& transactionId) { this->transactionId = transactionId; }
void Receipt::setPaymentDate(const std::string& paymentDate) { this->paymentDate = paymentDate; }
void Receipt::setPatientName(const std::string& patientName) { this->patientName = patientName; }
void Receipt::setPatientEmail(const std::string& patientEmail) { this->patientEmail = patientEmail; }
void Receipt::setPatientPhone(const std::string& patientPhone) { this->patientPhone = patientPhone; }
void Receipt::setAppointmentDate(const std::string& appointmentDate) { this->appointmentDate = appointmentDate; }

std::map<std::string, std::string> Receipt::toJson() const {
    std::map<std::string, std::string> json;
    json["id"] = std::to_string(id);
    json["receipt_number"] = receiptNumber;
    json["patient_id"] = std::to_string(patientId);
    json["appointment_id"] = appointmentId > 0 ? std::to_string(appointmentId) : "";
    json["amount"] = std::to_string(amount);
    json["tax_rate"] = std::to_string(taxRate);
    json["subtotal"] = std::to_string(subtotal);
    json["tax_amount"] = std::to_string(taxAmount);
    json["discount"] = std::to_string(discount);
    json["description"] = description;
    json["due_date"] = dueDate;
    json["generated_date"] = generatedDate;
    json["status"] = status;
    json["payment_method"] = paymentMethod;
    json["transaction_id"] = transactionId;
    json["payment_date"] = paymentDate;
    json["patient_name"] = patientName;
    json["patient_email"] = patientEmail;
    json["patient_phone"] = patientPhone;
    json["appointment_date"] = appointmentDate;
    json["is_paid"] = isPaid() ? "true" : "false";
    json["is_overdue"] = isOverdue() ? "true" : "false";
    json["can_be_paid"] = canBePaid() ? "true" : "false";
    json["formatted_amount"] = getFormattedAmount();
    json["formatted_due_date"] = getFormattedDueDate();
    return json;
}

bool Receipt::fromJson(const std::map<std::string, std::string>& data) {
    try {
        if (data.find("id") != data.end()) id = std::stoi(data.at("id"));
        if (data.find("receipt_number") != data.end()) receiptNumber = data.at("receipt_number");
        if (data.find("patient_id") != data.end()) patientId = std::stoi(data.at("patient_id"));
        if (data.find("appointment_id") != data.end() && !data.at("appointment_id").empty()) 
            appointmentId = std::stoi(data.at("appointment_id"));
        if (data.find("amount") != data.end()) amount = std::stod(data.at("amount"));
        if (data.find("tax_rate") != data.end()) taxRate = std::stod(data.at("tax_rate"));
        if (data.find("subtotal") != data.end()) subtotal = std::stod(data.at("subtotal"));
        if (data.find("tax_amount") != data.end()) taxAmount = std::stod(data.at("tax_amount"));
        if (data.find("discount") != data.end()) discount = std::stod(data.at("discount"));
        if (data.find("description") != data.end()) description = data.at("description");
        if (data.find("due_date") != data.end()) dueDate = data.at("due_date");
        if (data.find("generated_date") != data.end()) generatedDate = data.at("generated_date");
        if (data.find("status") != data.end()) status = data.at("status");
        if (data.find("payment_method") != data.end()) paymentMethod = data.at("payment_method");
        if (data.find("transaction_id") != data.end()) transactionId = data.at("transaction_id");
        if (data.find("payment_date") != data.end()) paymentDate = data.at("payment_date");
        if (data.find("patient_name") != data.end()) patientName = data.at("patient_name");
        if (data.find("patient_email") != data.end()) patientEmail = data.at("patient_email");
        if (data.find("patient_phone") != data.end()) patientPhone = data.at("patient_phone");
        if (data.find("appointment_date") != data.end()) appointmentDate = data.at("appointment_date");
        
        if (subtotal == 0.0 && taxAmount == 0.0) {
            calculateTax();
        }
        
        return true;
    } catch (...) {
        return false;
    }
}

bool Receipt::isPaid() const {
    return status == "paid";
}

bool Receipt::isOverdue() const {
    if (isPaid()) return false;
    
    std::string currentDate = "2024-01-15"; // In real app, use current date
    return dueDate < currentDate;
}

bool Receipt::canBePaid() const {
    return !isPaid() && status != "cancelled";
}

std::string Receipt::getFormattedAmount() const {
    std::stringstream ss;
    ss << std::fixed << std::setprecision(2) << "$" << amount;
    return ss.str();
}

std::string Receipt::getFormattedDueDate() const {
    if (dueDate.empty()) return "";
    
    std::tm tm = {};
    std::istringstream ss(dueDate);
    ss >> std::get_time(&tm, "%Y-%m-%d");
    
    if (ss.fail()) {
        return dueDate;
    }
    
    std::ostringstream oss;
    oss << std::put_time(&tm, "%B %d, %Y");
    return oss.str();
}

void Receipt::calculateTax() {
    subtotal = amount / (1 + taxRate/100);
    taxAmount = subtotal * (taxRate/100);
}

void Receipt::applyDiscount(double discountAmount) {
    discount = discountAmount;
    amount -= discount;
    calculateTax();
}

void Receipt::markAsPaid(const std::string& paymentMethod, const std::string& transactionId) {
    this->paymentMethod = paymentMethod;
    this->transactionId = transactionId;
    this->status = "paid";
    this->paymentDate = "2024-01-15"; // In real app, use current date
}

Receipt Receipt::fromMap(const std::map<std::string, std::string>& data) {
    Receipt receipt;
    receipt.fromJson(data);
    return receipt;
}

std::vector<Receipt> Receipt::getPatientReceipts(int patientId) {
    std::vector<Receipt> receipts;
    
    Receipt r1;
    r1.setId(1);
    r1.setReceiptNumber("RCPT-001");
    r1.setPatientId(patientId);
    r1.setAmount(150.00);
    r1.setDescription("Cardiology Consultation");
    r1.setDueDate("2024-01-30");
    r1.setGeneratedDate("2024-01-15");
    r1.setStatus("paid");
    r1.setPaymentMethod("Credit Card");
    r1.setTransactionId("TX-7890123456");
    r1.setPaymentDate("2024-01-15");
    r1.setPatientName("John Doe");
    r1.setAppointmentDate("2024-01-15");
    receipts.push_back(r1);
    
    Receipt r2;
    r2.setId(2);
    r2.setReceiptNumber("RCPT-002");
    r2.setPatientId(patientId);
    r2.setAmount(180.00);
    r2.setDescription("Neurology Consultation");
    r2.setDueDate("2024-02-15");
    r2.setGeneratedDate("2024-01-16");
    r2.setStatus("pending");
    r2.setPatientName("John Doe");
    r2.setAppointmentDate("2024-01-16");
    receipts.push_back(r2);
    
    Receipt r3;
    r3.setId(3);
    r3.setReceiptNumber("RCPT-003");
    r3.setPatientId(patientId);
    r3.setAmount(247.50);
    r3.setDescription("Emergency Orthopedic Treatment");
    r3.setDueDate("2024-01-20");
    r3.setGeneratedDate("2024-01-16");
    r3.setStatus("overdue");
    r3.setPatientName("John Doe");
    r3.setAppointmentDate("2024-01-16");
    receipts.push_back(r3);
    
    return receipts;
}

std::vector<Receipt> Receipt::getPendingReceipts() {
    std::vector<Receipt> allReceipts;
    
    auto patientReceipts = getPatientReceipts(1);
    for (const auto& receipt : patientReceipts) {
        if (receipt.getStatus() == "pending") {
            allReceipts.push_back(receipt);
        }
    }
    
    return allReceipts;
}

std::vector<Receipt> Receipt::getOverdueReceipts() {
    std::vector<Receipt> allReceipts;
    
    auto patientReceipts = getPatientReceipts(1);
    for (const auto& receipt : patientReceipts) {
        if (receipt.isOverdue()) {
            allReceipts.push_back(receipt);
        }
    }
    
    return allReceipts;
}

double Receipt::getTotalRevenue() {
    double total = 0.0;
    auto patientReceipts = getPatientReceipts(1);
    for (const auto& receipt : patientReceipts) {
        if (receipt.isPaid()) {
            total += receipt.getAmount();
        }
    }
    return total;
}

Payment::Payment() : id(0), receiptId(0), amount(0.0), 
    paymentDate(""), paymentMethod(""), transactionId(""),
    patientName(""), receiptNumber("") {}

Payment::Payment(int id, int receiptId, double amount, 
                 const std::string& paymentMethod, const std::string& transactionId)
    : id(id), receiptId(receiptId), amount(amount), 
      paymentDate(""), paymentMethod(paymentMethod), transactionId(transactionId),
      patientName(""), receiptNumber("") {}

int Payment::getId() const { return id; }
int Payment::getReceiptId() const { return receiptId; }
double Payment::getAmount() const { return amount; }
std::string Payment::getPaymentDate() const { return paymentDate; }
std::string Payment::getPaymentMethod() const { return paymentMethod; }
std::string Payment::getTransactionId() const { return transactionId; }
std::string Payment::getPatientName() const { return patientName; }
std::string Payment::getReceiptNumber() const { return receiptNumber; }

void Payment::setId(int id) { this->id = id; }
void Payment::setReceiptId(int receiptId) { this->receiptId = receiptId; }
void Payment::setAmount(double amount) { this->amount = amount; }
void Payment::setPaymentDate(const std::string& paymentDate) { this->paymentDate = paymentDate; }
void Payment::setPaymentMethod(const std::string& paymentMethod) { this->paymentMethod = paymentMethod; }
void Payment::setTransactionId(const std::string& transactionId) { this->transactionId = transactionId; }
void Payment::setPatientName(const std::string& patientName) { this->patientName = patientName; }
void Payment::setReceiptNumber(const std::string& receiptNumber) { this->receiptNumber = receiptNumber; }

std::map<std::string, std::string> Payment::toJson() const {
    std::map<std::string, std::string> json;
    json["id"] = std::to_string(id);
    json["receipt_id"] = std::to_string(receiptId);
    json["amount"] = std::to_string(amount);
    json["payment_date"] = paymentDate;
    json["payment_method"] = paymentMethod;
    json["transaction_id"] = transactionId;
    json["patient_name"] = patientName;
    json["receipt_number"] = receiptNumber;
    json["is_valid"] = isValid() ? "true" : "false";
    json["formatted_amount"] = getFormattedAmount();
    json["formatted_date"] = getFormattedDate();
    json["payment_type"] = getPaymentType();
    return json;
}

bool Payment::fromJson(const std::map<std::string, std::string>& data) {
    try {
        if (data.find("id") != data.end()) id = std::stoi(data.at("id"));
        if (data.find("receipt_id") != data.end()) receiptId = std::stoi(data.at("receipt_id"));
        if (data.find("amount") != data.end()) amount = std::stod(data.at("amount"));
        if (data.find("payment_date") != data.end()) paymentDate = data.at("payment_date");
        if (data.find("payment_method") != data.end()) paymentMethod = data.at("payment_method");
        if (data.find("transaction_id") != data.end()) transactionId = data.at("transaction_id");
        if (data.find("patient_name") != data.end()) patientName = data.at("patient_name");
        if (data.find("receipt_number") != data.end()) receiptNumber = data.at("receipt_number");
        return true;
    } catch (...) {
        return false;
    }
}

bool Payment::isValid() const {
    return amount > 0.0 && !paymentMethod.empty() && !transactionId.empty();
}

std::string Payment::getFormattedAmount() const {
    std::stringstream ss;
    ss << std::fixed << std::setprecision(2) << "$" << amount;
    return ss.str();
}

std::string Payment::getFormattedDate() const {
    if (paymentDate.empty()) return "";
    
    std::tm tm = {};
    std::istringstream ss(paymentDate);
    ss >> std::get_time(&tm, "%Y-%m-%d");
    
    if (ss.fail()) {
        return paymentDate;
    }
    
    std::ostringstream oss;
    oss << std::put_time(&tm, "%B %d, %Y");
    return oss.str();
}

std::string Payment::getPaymentType() const {
    if (paymentMethod.find("card") != std::string::npos || 
        paymentMethod.find("Card") != std::string::npos) {
        return "Credit/Debit Card";
    } else if (paymentMethod.find("bank") != std::string::npos || 
               paymentMethod.find("Bank") != std::string::npos) {
        return "Bank Transfer";
    } else if (paymentMethod.find("cash") != std::string::npos || 
               paymentMethod.find("Cash") != std::string::npos) {
        return "Cash";
    } else if (paymentMethod.find("mobile") != std::string::npos) {
        return "Mobile Payment";
    }
    return paymentMethod;
}

Payment Payment::fromMap(const std::map<std::string, std::string>& data) {
    Payment payment;
    payment.fromJson(data);
    return payment;
}

std::vector<Payment> Payment::getRecentPayments(int limit) {
    std::vector<Payment> payments;
    
    Payment p1;
    p1.setId(1);
    p1.setReceiptId(1);
    p1.setAmount(150.00);
    p1.setPaymentDate("2024-01-15");
    p1.setPaymentMethod("Credit Card");
    p1.setTransactionId("TX-7890123456");
    p1.setPatientName("John Doe");
    p1.setReceiptNumber("RCPT-001");
    payments.push_back(p1);
    
    Payment p2;
    p2.setId(2);
    p2.setReceiptId(4);
    p2.setAmount(110.00);
    p2.setPaymentDate("2024-01-10");
    p2.setPaymentMethod("Bank Transfer");
    p2.setTransactionId("TX-1234567890");
    p2.setPatientName("Sarah Ahmed");
    p2.setReceiptNumber("RCPT-004");
    payments.push_back(p2);
    
    if (limit > 0 && payments.size() > limit) {
        payments.resize(limit);
    }
    
    return payments;
}

std::vector<Payment> Payment::getPaymentsByDateRange(const std::string& startDate, 
                                                    const std::string& endDate) {
    auto payments = getRecentPayments(0);
    std::vector<Payment> filtered;
    
    for (const auto& payment : payments) {
        if (payment.getPaymentDate() >= startDate && 
            payment.getPaymentDate() <= endDate) {
            filtered.push_back(payment);
        }
    }
    
    return filtered;
}

double Payment::getTotalPaidToday() {
    double total = 0.0;
    auto payments = getRecentPayments(0);
    
    std::string today = "2024-01-15";
    for (const auto& payment : payments) {
        if (payment.getPaymentDate() == today) {
            total += payment.getAmount();
        }
    }
    
    return total;
}

ReceiptService::ReceiptService() : id(0), receiptId(0), description(""), 
    quantity(1), unitPrice(0.0), amount(0.0) {}

ReceiptService::ReceiptService(int id, int receiptId, const std::string& description, 
                               double unitPrice, int quantity)
    : id(id), receiptId(receiptId), description(description), 
      quantity(quantity), unitPrice(unitPrice), amount(0.0) {
    calculateAmount();
}

int ReceiptService::getId() const { return id; }
int ReceiptService::getReceiptId() const { return receiptId; }
std::string ReceiptService::getDescription() const { return description; }
int ReceiptService::getQuantity() const { return quantity; }
double ReceiptService::getUnitPrice() const { return unitPrice; }
double ReceiptService::getAmount() const { return amount; }

void ReceiptService::setId(int id) { this->id = id; }
void ReceiptService::setReceiptId(int receiptId) { this->receiptId = receiptId; }
void ReceiptService::setDescription(const std::string& description) { this->description = description; }
void ReceiptService::setQuantity(int quantity) { this->quantity = quantity; calculateAmount(); }
void ReceiptService::setUnitPrice(double unitPrice) { this->unitPrice = unitPrice; calculateAmount(); }
void ReceiptService::setAmount(double amount) { this->amount = amount; }

void ReceiptService::calculateAmount() {
    amount = unitPrice * quantity;
}

std::map<std::string, std::string> ReceiptService::toJson() const {
    std::map<std::string, std::string> json;
    json["id"] = std::to_string(id);
    json["receipt_id"] = std::to_string(receiptId);
    json["description"] = description;
    json["quantity"] = std::to_string(quantity);
    json["unit_price"] = std::to_string(unitPrice);
    json["amount"] = std::to_string(amount);
    return json;
}

bool ReceiptService::fromJson(const std::map<std::string, std::string>& data) {
    try {
        if (data.find("id") != data.end()) id = std::stoi(data.at("id"));
        if (data.find("receipt_id") != data.end()) receiptId = std::stoi(data.at("receipt_id"));
        if (data.find("description") != data.end()) description = data.at("description");
        if (data.find("quantity") != data.end()) quantity = std::stoi(data.at("quantity"));
        if (data.find("unit_price") != data.end()) unitPrice = std::stod(data.at("unit_price"));
        if (data.find("amount") != data.end()) amount = std::stod(data.at("amount"));
        return true;
    } catch (...) {
        return false;
    }
}

ReceiptService ReceiptService::fromMap(const std::map<std::string, std::string>& data) {
    ReceiptService service;
    service.fromJson(data);
    return service;
}

std::string InvoiceGenerator::generateInvoiceNumber() {
    std::random_device rd;
    std::mt19937 gen(rd());
    std::uniform_int_distribution<> dis(100000, 999999);
    
    std::stringstream ss;
    ss << "INV-" << std::setw(6) << std::setfill('0') << dis(gen);
    return ss.str();
}

std::map<std::string, std::string> InvoiceGenerator::generateInvoice(const Receipt& receipt, 
                                                                     const std::vector<ReceiptService>& services) {
    std::map<std::string, std::string> invoice;
    
    invoice["invoice_number"] = generateInvoiceNumber();
    invoice["receipt_number"] = receipt.getReceiptNumber();
    invoice["patient_name"] = receipt.getPatientName();
    invoice["patient_email"] = receipt.getPatientEmail();
    invoice["patient_phone"] = receipt.getPatientPhone();
    invoice["invoice_date"] = getCurrentDate();
    invoice["due_date"] = receipt.getFormattedDueDate();
    
    double servicesTotal = 0.0;
    std::string servicesHtml;
    
    for (size_t i = 0; i < services.size(); ++i) {
        const auto& service = services[i];
        servicesTotal += service.getAmount();
        
        servicesHtml += "Service " + std::to_string(i+1) + ": " + 
                       service.getDescription() + " - " +
                       std::to_string(service.getQuantity()) + " x " +
                       formatCurrency(service.getUnitPrice()) + " = " +
                       formatCurrency(service.getAmount()) + "\n";
    }
    
    invoice["services"] = servicesHtml;
    invoice["subtotal"] = formatCurrency(receipt.getSubtotal());
    invoice["tax_amount"] = formatCurrency(receipt.getTaxAmount());
    invoice["discount"] = formatCurrency(receipt.getDiscount());
    invoice["total_amount"] = receipt.getFormattedAmount();
    invoice["status"] = receipt.getStatus();
    
    return invoice;
}

std::string InvoiceGenerator::formatCurrency(double amount) {
    std::stringstream ss;
    ss << std::fixed << std::setprecision(2) << "$" << amount;
    return ss.str();
}

std::string InvoiceGenerator::getCurrentDate() {
    std::time_t t = std::time(nullptr);
    std::tm tm = *std::localtime(&t);
    
    std::ostringstream oss;
    oss << std::put_time(&tm, "%Y-%m-%d");
    return oss.str();
}

std::string InvoiceGenerator::getDueDate(int daysFromNow) {
    std::time_t t = std::time(nullptr);
    t += daysFromNow * 24 * 60 * 60;
    
    std::tm tm = *std::localtime(&t);
    std::ostringstream oss;
    oss << std::put_time(&tm, "%Y-%m-%d");
    return oss.str();
}

void InvoiceGenerator::sendEmailNotification(const std::string& toEmail, 
                                            const std::string& subject, 
                                            const std::string& body) {
    // This would integrate with an email service
    std::cout << "[EMAIL] To: " << toEmail 
              << "\nSubject: " << subject 
              << "\nBody: " << body << std::endl;
}

void InvoiceGenerator::sendPaymentReminder(const Receipt& receipt) {
    std::string subject = "Payment Reminder - Receipt #" + receipt.getReceiptNumber();
    std::string body = "Dear " + receipt.getPatientName() + ",\n\n"
                      "This is a reminder that your payment of " + receipt.getFormattedAmount() + 
                      " for " + receipt.getDescription() + " is due on " + 
                      receipt.getFormattedDueDate() + ".\n\n"
                      "Please make the payment at your earliest convenience.\n\n"
                      "Thank you,\nMediCare+ Hospital";
    
    sendEmailNotification(receipt.getPatientEmail(), subject, body);
}

void InvoiceGenerator::sendPaymentConfirmation(const Payment& payment) {
    std::string subject = "Payment Confirmation - Receipt #" + payment.getReceiptNumber();
    std::string body = "Dear " + payment.getPatientName() + ",\n\n"
                      "We have successfully received your payment of " + payment.getFormattedAmount() + 
                      ".\nTransaction ID: " + payment.getTransactionId() + 
                      "\nPayment Method: " + payment.getPaymentType() + 
                      "\nDate: " + payment.getFormattedDate() + "\n\n"
                      "Thank you for your payment!\n\n"
                      "MediCare+ Hospital";
    
    // In real app, get email from database
    sendEmailNotification("patient@example.com", subject, body);
}