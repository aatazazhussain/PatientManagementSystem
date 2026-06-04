#ifndef BILLING_H
#define BILLING_H

#include <string>
#include <vector>
#include <map>

class Receipt {
private:
    int id;
    std::string receiptNumber;
    int patientId;
    int appointmentId;
    double amount;
    double taxRate;
    double subtotal;
    double taxAmount;
    double discount;
    std::string description;
    std::string dueDate;
    std::string generatedDate;
    std::string status;
    std::string paymentMethod;
    std::string transactionId;
    std::string paymentDate;
    
    std::string patientName;
    std::string patientEmail;
    std::string patientPhone;
    std::string appointmentDate;

public:
    Receipt();
    Receipt(int id, const std::string& receiptNumber, int patientId, 
            double amount, const std::string& description, 
            const std::string& dueDate);
    
    int getId() const;
    std::string getReceiptNumber() const;
    int getPatientId() const;
    int getAppointmentId() const;
    double getAmount() const;
    double getTaxRate() const;
    double getSubtotal() const;
    double getTaxAmount() const;
    double getDiscount() const;
    std::string getDescription() const;
    std::string getDueDate() const;
    std::string getGeneratedDate() const;
    std::string getStatus() const;
    std::string getPaymentMethod() const;
    std::string getTransactionId() const;
    std::string getPaymentDate() const;
    std::string getPatientName() const;
    std::string getPatientEmail() const;
    std::string getPatientPhone() const;
    std::string getAppointmentDate() const;
    
    void setId(int id);
    void setReceiptNumber(const std::string& receiptNumber);
    void setPatientId(int patientId);
    void setAppointmentId(int appointmentId);
    void setAmount(double amount);
    void setTaxRate(double taxRate);
    void setSubtotal(double subtotal);
    void setTaxAmount(double taxAmount);
    void setDiscount(double discount);
    void setDescription(const std::string& description);
    void setDueDate(const std::string& dueDate);
    void setGeneratedDate(const std::string& generatedDate);
    void setStatus(const std::string& status);
    void setPaymentMethod(const std::string& paymentMethod);
    void setTransactionId(const std::string& transactionId);
    void setPaymentDate(const std::string& paymentDate);
    void setPatientName(const std::string& patientName);
    void setPatientEmail(const std::string& patientEmail);
    void setPatientPhone(const std::string& patientPhone);
    void setAppointmentDate(const std::string& appointmentDate);
    
    std::map<std::string, std::string> toJson() const;
    bool fromJson(const std::map<std::string, std::string>& data);
    
    bool isPaid() const;
    bool isOverdue() const;
    bool canBePaid() const;
    std::string getFormattedAmount() const;
    std::string getFormattedDueDate() const;
    
    void calculateTax();
    void applyDiscount(double discountAmount);
    void markAsPaid(const std::string& paymentMethod, const std::string& transactionId);
    
    static Receipt fromMap(const std::map<std::string, std::string>& data);
    static std::vector<Receipt> getPatientReceipts(int patientId);
    static std::vector<Receipt> getPendingReceipts();
    static std::vector<Receipt> getOverdueReceipts();
    static double getTotalRevenue();
};

class Payment {
private:
    int id;
    int receiptId;
    double amount;
    std::string paymentDate;
    std::string paymentMethod;
    std::string transactionId;
    
    std::string patientName;
    std::string receiptNumber;

public:
    Payment();
    Payment(int id, int receiptId, double amount, 
            const std::string& paymentMethod, const std::string& transactionId);
    
    int getId() const;
    int getReceiptId() const;
    double getAmount() const;
    std::string getPaymentDate() const;
    std::string getPaymentMethod() const;
    std::string getTransactionId() const;
    std::string getPatientName() const;
    std::string getReceiptNumber() const;
    
    void setId(int id);
    void setReceiptId(int receiptId);
    void setAmount(double amount);
    void setPaymentDate(const std::string& paymentDate);
    void setPaymentMethod(const std::string& paymentMethod);
    void setTransactionId(const std::string& transactionId);
    void setPatientName(const std::string& patientName);
    void setReceiptNumber(const std::string& receiptNumber);
    
    std::map<std::string, std::string> toJson() const;
    bool fromJson(const std::map<std::string, std::string>& data);
    
    bool isValid() const;
    std::string getFormattedAmount() const;
    std::string getFormattedDate() const;
    std::string getPaymentType() const;
    
    static Payment fromMap(const std::map<std::string, std::string>& data);
    static std::vector<Payment> getRecentPayments(int limit = 10);
    static std::vector<Payment> getPaymentsByDateRange(const std::string& startDate, 
                                                      const std::string& endDate);
    static double getTotalPaidToday();
};

class ReceiptService {
private:
    int id;
    int receiptId;
    std::string description;
    int quantity;
    double unitPrice;
    double amount;

public:
    ReceiptService();
    ReceiptService(int id, int receiptId, const std::string& description, 
                   double unitPrice, int quantity = 1);
    
    int getId() const;
    int getReceiptId() const;
    std::string getDescription() const;
    int getQuantity() const;
    double getUnitPrice() const;
    double getAmount() const;
    
    void setId(int id);
    void setReceiptId(int receiptId);
    void setDescription(const std::string& description);
    void setQuantity(int quantity);
    void setUnitPrice(double unitPrice);
    void setAmount(double amount);
    
    void calculateAmount();
    
    std::map<std::string, std::string> toJson() const;
    bool fromJson(const std::map<std::string, std::string>& data);
    
    static ReceiptService fromMap(const std::map<std::string, std::string>& data);
};

class InvoiceGenerator {
public:
    static std::string generateInvoiceNumber();
    static std::map<std::string, std::string> generateInvoice(const Receipt& receipt, 
                                                             const std::vector<ReceiptService>& services);
    static std::string formatCurrency(double amount);
    static std::string getCurrentDate();
    static std::string getDueDate(int daysFromNow = 15);
    
    static void sendEmailNotification(const std::string& toEmail, 
                                     const std::string& subject, 
                                     const std::string& body);
    static void sendPaymentReminder(const Receipt& receipt);
    static void sendPaymentConfirmation(const Payment& payment);
};

#endif