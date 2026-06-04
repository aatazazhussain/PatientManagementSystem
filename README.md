# Patient Management System

## Overview
This is a Patient Management System developed in C++ using SQLite for database management and a GUI framework for user interaction. The system is designed to efficiently handle hospital operations including patient registration, doctor management, appointments, billing, and emergency handling.

---

## Modules

### Admin Module
The admin acts as the central controller of the system with full access to manage hospital operations.

Key responsibilities:
- Manage doctor records (add, update, delete, view doctor information)
- Manage patient records (create, update, and remove patient data)
- Create and manage doctor appointment slots
- Generate billing invoices and receipts for patients after treatment

---

### Patient Module
Patients interact with the system to access hospital services and manage their medical activities.

Key functionalities:
- View available doctors and their schedules
- Book appointments using two modes:
  - Normal Appointment: Select from available time slots
  - Emergency Appointment: Triggers an immediate alert to admin via SMS using a third-party API
- Make payments for appointments or medical services
- View medical history and personal health records

---

## Database Design
The system is built on SQLite and uses structured relational tables for efficient data management.

Core tables include:
- Patients
- Doctors
- Appointments
- Billing

These tables are interconnected to ensure proper data flow and consistency across the system.

---

## System Features
- Role-based access (Admin and Patient)
- Appointment scheduling system
- Emergency notification system via SMS API integration
- Billing and invoice generation
- Persistent storage using SQLite

---

## Technology Stack
- C++
- SQLite
- wxWidgets (or equivalent GUI framework)
- libcurl for API integration (SMS service such as Twilio)

---

## Notes
The system is designed with modular architecture to allow future expansion such as:
- Online dashboard integration
- Advanced analytics for hospital data
- Cloud database migration
- Enhanced notification system