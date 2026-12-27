/**
 * MedCore Hospital ERP - LocalStorage Data & Seed Management
 */
(function (window) {
  'use strict';

  const PREFIX = 'medcore_hms_';

  const KEYS = {
    USERS: PREFIX + 'users',
    SESSION: PREFIX + 'session',
    REMEMBER: PREFIX + 'remember',
    PATIENTS: PREFIX + 'patients',
    DOCTORS: PREFIX + 'doctors',
    DEPARTMENTS: PREFIX + 'departments',
    APPOINTMENTS: PREFIX + 'appointments',
    OPD_QUEUE: PREFIX + 'opd_queue',
    BEDS: PREFIX + 'beds',
    ADMISSIONS: PREFIX + 'admissions',
    MEDICINES: PREFIX + 'medicines',
    PHARMACY_SALES: PREFIX + 'pharmacy_sales',
    LAB_TESTS: PREFIX + 'lab_tests',
    INVOICES: PREFIX + 'invoices',
    STAFF: PREFIX + 'staff',
    EMERGENCIES: PREFIX + 'emergencies',
    PRESCRIPTIONS: PREFIX + 'prescriptions',
    ACTIVITY_LOGS: PREFIX + 'activity_logs',
    SETTINGS: PREFIX + 'settings',
    SEEDED: PREFIX + 'seeded_v1'
  };

  function todayStr(offsetDays = 0) {
    const d = new Date();
    d.setDate(d.getDate() + offsetDays);
    return d.toISOString().split('T')[0];
  }

  function nowIso() {
    return new Date().toISOString();
  }

  function getSeedData() {
    const today = todayStr(0);
    const yesterday = todayStr(-1);
    const twoDaysAgo = todayStr(-2);
    const tomorrow = todayStr(1);

    return {
      settings: {
        hospitalName: 'MedCore General Hospital',
        tagline: 'Enterprise Healthcare ERP',
        email: 'contact@medcorehospital.com',
        phone: '+1 (555) 234-8900',
        address: '450 Medical Center Blvd, Suite 100, Boston, MA 02115',
        currency: '$',
        taxRate: 5,
        theme: 'default',
        logo: 'assets/icons/logo.svg'
      },
      users: [
        { id: 'USR-001', name: 'Dr. Evelyn Vance', email: 'admin@hospital.com', password: 'admin123', role: 'Admin', phone: '+1 (555) 100-0001', avatar: 'EV' },
        { id: 'USR-002', name: 'Dr. Marcus Sterling', email: 'doctor@hospital.com', password: 'doctor123', role: 'Doctor', doctorId: 'DOC-001', phone: '+1 (555) 100-0002', avatar: 'MS' },
        { id: 'USR-003', name: 'Clara Jenkins', email: 'reception@hospital.com', password: 'reception123', role: 'Receptionist', phone: '+1 (555) 100-0003', avatar: 'CJ' },
        { id: 'USR-004', name: 'Nolan Patel', email: 'pharmacy@hospital.com', password: 'pharmacy123', role: 'Pharmacist', phone: '+1 (555) 100-0004', avatar: 'NP' }
      ],
      departments: [
        { id: 'DEP-001', name: 'Cardiology', head: 'Dr. Marcus Sterling', floor: '3rd Floor, Wing A', phone: 'Ext. 301', description: 'Cardiac care, ECG, echocardiography & interventional cardiology.', status: 'Active' },
        { id: 'DEP-002', name: 'Neurology', head: 'Dr. Elena Rostova', floor: '4th Floor, Wing B', phone: 'Ext. 402', description: 'Brain, spine, stroke & neuromuscular disorder management.', status: 'Active' },
        { id: 'DEP-003', name: 'Orthopedics', head: 'Dr. Liam O\'Connor', floor: '2nd Floor, Wing A', phone: 'Ext. 204', description: 'Bone, joint replacement, sports medicine & trauma care.', status: 'Active' },
        { id: 'DEP-004', name: 'Pediatrics', head: 'Dr. Priya Nair', floor: '1st Floor, Wing C', phone: 'Ext. 105', description: 'Comprehensive neonatal, infant & adolescent healthcare.', status: 'Active' },
        { id: 'DEP-005', name: 'General Medicine', head: 'Dr. Arthur Pendelton', floor: '1st Floor, Wing A', phone: 'Ext. 101', description: 'Primary internal medicine, chronic disease & preventive care.', status: 'Active' },
        { id: 'DEP-006', name: 'Gynecology', head: 'Dr. Sofia Alvarez', floor: '2nd Floor, Wing C', phone: 'Ext. 210', description: 'Obstetrics, maternity, women\'s health & prenatal care.', status: 'Active' },
        { id: 'DEP-007', name: 'Emergency', head: 'Dr. Derek Vance', floor: 'Ground Floor, Bay 1', phone: 'Ext. 911', description: '24/7 Level-1 trauma, triage and acute emergency stabilization.', status: 'Active' },
        { id: 'DEP-008', name: 'Radiology', head: 'Dr. Hannah Kim', floor: 'Basement, Wing B', phone: 'Ext. 012', description: 'MRI, CT Scan, Digital X-Ray & Ultrasound imaging.', status: 'Active' },
        { id: 'DEP-009', name: 'Dermatology', head: 'Dr. Lucas Bennett', floor: '3rd Floor, Wing C', phone: 'Ext. 315', description: 'Clinical dermatology, skin allergy & laser therapeutics.', status: 'Active' }
      ],
      doctors: [
        { id: 'DOC-001', name: 'Dr. Marcus Sterling', specialization: 'Interventional Cardiologist', qualification: 'MD, FACC', experience: 14, phone: '+1 (555) 301-1101', email: 'm.sterling@hospital.com', department: 'Cardiology', fee: 180, availableDays: 'Mon, Tue, Wed, Fri', availableTime: '09:00 AM - 03:00 PM', status: 'Available', color: '#0284c7' },
        { id: 'DOC-002', name: 'Dr. Elena Rostova', specialization: 'Senior Neurologist', qualification: 'MD, DM (Neuro)', experience: 11, phone: '+1 (555) 301-1102', email: 'e.rostova@hospital.com', department: 'Neurology', fee: 200, availableDays: 'Mon, Wed, Thu, Sat', availableTime: '10:00 AM - 04:00 PM', status: 'Available', color: '#7c3aed' },
        { id: 'DOC-003', name: 'Dr. Liam O\'Connor', specialization: 'Orthopedic Surgeon', qualification: 'MS (Ortho), FACS', experience: 16, phone: '+1 (555) 301-1103', email: 'l.oconnor@hospital.com', department: 'Orthopedics', fee: 170, availableDays: 'Tue, Thu, Fri', availableTime: '09:30 AM - 02:30 PM', status: 'In Surgery', color: '#0d9488' },
        { id: 'DOC-004', name: 'Dr. Priya Nair', specialization: 'Pediatrician', qualification: 'MD (Pediatrics)', experience: 9, phone: '+1 (555) 301-1104', email: 'p.nair@hospital.com', department: 'Pediatrics', fee: 120, availableDays: 'Mon - Sat', availableTime: '08:30 AM - 01:30 PM', status: 'Available', color: '#ec4899' },
        { id: 'DOC-005', name: 'Dr. Arthur Pendelton', specialization: 'Internal Medicine', qualification: 'MD, FACP', experience: 19, phone: '+1 (555) 301-1105', email: 'a.pendelton@hospital.com', department: 'General Medicine', fee: 110, availableDays: 'Mon - Fri', availableTime: '09:00 AM - 05:00 PM', status: 'Available', color: '#2563eb' },
        { id: 'DOC-006', name: 'Dr. Sofia Alvarez', specialization: 'OB/GYN Specialist', qualification: 'MD, FACOG', experience: 12, phone: '+1 (555) 301-1106', email: 's.alvarez@hospital.com', department: 'Gynecology', fee: 160, availableDays: 'Mon, Tue, Thu, Fri', availableTime: '10:00 AM - 04:00 PM', status: 'Available', color: '#db2777' },
        { id: 'DOC-007', name: 'Dr. Derek Vance', specialization: 'Emergency Medicine', qualification: 'MD, FACEP', experience: 13, phone: '+1 (555) 301-1107', email: 'd.vance@hospital.com', department: 'Emergency', fee: 150, availableDays: 'Mon - Sun (Shift)', availableTime: '24/7 Rotation', status: 'On Duty', color: '#dc2626' },
        { id: 'DOC-008', name: 'Dr. Hannah Kim', specialization: 'Diagnostic Radiologist', qualification: 'MD, FRCR', experience: 10, phone: '+1 (555) 301-1108', email: 'h.kim@hospital.com', department: 'Radiology', fee: 140, availableDays: 'Mon - Fri', availableTime: '08:00 AM - 04:00 PM', status: 'Available', color: '#4f46e5' },
        { id: 'DOC-009', name: 'Dr. Lucas Bennett', specialization: 'Consultant Dermatologist', qualification: 'MD (Derm)', experience: 8, phone: '+1 (555) 301-1109', email: 'l.bennett@hospital.com', department: 'Dermatology', fee: 130, availableDays: 'Tue, Wed, Fri, Sat', availableTime: '11:00 AM - 05:00 PM', status: 'On Leave', color: '#d97706' }
      ],
      patients: [
        { id: 'PAT-1001', name: 'Jameson Carter', gender: 'Male', age: 54, dob: '1972-04-12', phone: '+1 (555) 401-2001', email: 'j.carter@email.com', address: '128 Oakwood Ave, Boston, MA', bloodGroup: 'O+', emergencyContact: 'Martha Carter (+1 555-401-9901)', medicalHistory: 'Hypertension, Mild Coronary Artery Disease', allergies: 'Penicillin', registrationDate: todayStr(-15), treatmentStatus: 'Under Observation' },
        { id: 'PAT-1002', name: 'Sophia Chen', gender: 'Female', age: 31, dob: '1995-08-22', phone: '+1 (555) 401-2002', email: 'sophia.chen@email.com', address: '42 Beacon St, Cambridge, MA', bloodGroup: 'A+', emergencyContact: 'David Chen (+1 555-401-9902)', medicalHistory: 'Migraine, Seasonal Asthma', allergies: 'None', registrationDate: todayStr(-12), treatmentStatus: 'Outpatient' },
        { id: 'PAT-1003', name: 'Robert Miller', gender: 'Male', age: 67, dob: '1959-01-30', phone: '+1 (555) 401-2003', email: 'r.miller@email.com', address: '719 Harbor Rd, Quincy, MA', bloodGroup: 'B+', emergencyContact: 'Susan Miller (+1 555-401-9903)', medicalHistory: 'Type 2 Diabetes, Osteoarthritis', allergies: 'Sulfa Drugs', registrationDate: todayStr(-10), treatmentStatus: 'Admitted (IPD)' },
        { id: 'PAT-1004', name: 'Amara Okafor', gender: 'Female', age: 28, dob: '1998-11-05', phone: '+1 (555) 401-2004', email: 'amara.o@email.com', address: '89 Commonwealth Ave, Boston, MA', bloodGroup: 'O-', emergencyContact: 'Chidi Okafor (+1 555-401-9904)', medicalHistory: 'Prenatal Care - 2nd Trimester', allergies: 'Latex', registrationDate: todayStr(-8), treatmentStatus: 'Outpatient' },
        { id: 'PAT-1005', name: 'Ethan Brooks', gender: 'Male', age: 9, dob: '2017-06-14', phone: '+1 (555) 401-2005', email: 'brooks.family@email.com', address: '310 Maple Ln, Brookline, MA', bloodGroup: 'A-', emergencyContact: 'Laura Brooks (+1 555-401-9905)', medicalHistory: 'Childhood Bronchitis', allergies: 'Peanuts', registrationDate: todayStr(-6), treatmentStatus: 'Recovered' },
        { id: 'PAT-1006', name: 'Isabella Rossi', gender: 'Female', age: 45, dob: '1981-03-19', phone: '+1 (555) 401-2006', email: 'i.rossi@email.com', address: '55 Newbury St, Boston, MA', bloodGroup: 'AB+', emergencyContact: 'Marco Rossi (+1 555-401-9906)', medicalHistory: 'Hypothyroidism, Hyperlipidemia', allergies: 'None', registrationDate: todayStr(-4), treatmentStatus: 'Outpatient' },
        { id: 'PAT-1007', name: 'William Thornton', gender: 'Male', age: 72, dob: '1954-09-02', phone: '+1 (555) 401-2007', email: 'w.thornton@email.com', address: '902 Elm St, Newton, MA', bloodGroup: 'O+', emergencyContact: 'Grace Thornton (+1 555-401-9907)', medicalHistory: 'Atrial Fibrillation, Post-op Knee', allergies: 'Aspirin', registrationDate: todayStr(-3), treatmentStatus: 'Admitted (IPD)' },
        { id: 'PAT-1008', name: 'Maya Lin', gender: 'Female', age: 38, dob: '1988-12-11', phone: '+1 (555) 401-2008', email: 'maya.lin@email.com', address: '17 Charles St, Boston, MA', bloodGroup: 'B-', emergencyContact: 'Ken Lin (+1 555-401-9908)', medicalHistory: 'Eczema, Vitamin D Deficiency', allergies: 'Dust Mites', registrationDate: todayStr(-2), treatmentStatus: 'Outpatient' },
        { id: 'PAT-1009', name: 'Daniel Kowalski', gender: 'Male', age: 41, dob: '1985-05-27', phone: '+1 (555) 401-2009', email: 'd.kowalski@email.com', address: '204 Boylston St, Boston, MA', bloodGroup: 'A+', emergencyContact: 'Anna Kowalski (+1 555-401-9909)', medicalHistory: 'Lumbar Disc Herniation', allergies: 'Ibuprofen', registrationDate: yesterday, treatmentStatus: 'Emergency' },
        { id: 'PAT-1010', name: 'Olivia Jenkins', gender: 'Female', age: 24, dob: '2002-02-08', phone: '+1 (555) 401-2010', email: 'o.jenkins@email.com', address: '61 Tremont St, Boston, MA', bloodGroup: 'O+', emergencyContact: 'Mark Jenkins (+1 555-401-9910)', medicalHistory: 'Healthy, Routine Checkup', allergies: 'None', registrationDate: today, treatmentStatus: 'Outpatient' }
      ],
      appointments: [
        { id: 'APT-2001', patientId: 'PAT-1001', doctorId: 'DOC-001', department: 'Cardiology', date: today, timeSlot: '09:30 AM', reason: 'Routine ECG & BP Follow-up', fee: 180, status: 'Checked In' },
        { id: 'APT-2002', patientId: 'PAT-1002', doctorId: 'DOC-002', department: 'Neurology', date: today, timeSlot: '10:30 AM', reason: 'Chronic Migraine Evaluation', fee: 200, status: 'Confirmed' },
        { id: 'APT-2003', patientId: 'PAT-1004', doctorId: 'DOC-006', department: 'Gynecology', date: today, timeSlot: '11:00 AM', reason: '2nd Trimester Prenatal Check', fee: 160, status: 'Scheduled' },
        { id: 'APT-2004', patientId: 'PAT-1005', doctorId: 'DOC-004', department: 'Pediatrics', date: today, timeSlot: '11:30 AM', reason: 'Respiratory Follow-up', fee: 120, status: 'Completed' },
        { id: 'APT-2005', patientId: 'PAT-1006', doctorId: 'DOC-005', department: 'General Medicine', date: today, timeSlot: '01:00 PM', reason: 'Thyroid & Lipid Review', fee: 110, status: 'Scheduled' },
        { id: 'APT-2006', patientId: 'PAT-1010', doctorId: 'DOC-001', department: 'Cardiology', date: today, timeSlot: '02:00 PM', reason: 'Palpitations Consultation', fee: 180, status: 'Confirmed' },
        { id: 'APT-2007', patientId: 'PAT-1008', doctorId: 'DOC-009', department: 'Dermatology', date: tomorrow, timeSlot: '11:30 AM', reason: 'Eczema Flare-up', fee: 130, status: 'Scheduled' },
        { id: 'APT-2008', patientId: 'PAT-1003', doctorId: 'DOC-003', department: 'Orthopedics', date: yesterday, timeSlot: '10:00 AM', reason: 'Knee Joint Pain', fee: 170, status: 'Completed' },
        { id: 'APT-2009', patientId: 'PAT-1007', doctorId: 'DOC-001', department: 'Cardiology', date: twoDaysAgo, timeSlot: '02:30 PM', reason: 'AFib Medication Review', fee: 180, status: 'Completed' }
      ],
      opdQueue: [
        { id: 'OPD-001', token: 'T-101', patientId: 'PAT-1001', doctorId: 'DOC-001', department: 'Cardiology', visitType: 'Appointment', arrivalTime: '09:18 AM', status: 'In Consultation', date: today, notes: 'Vitals stable: BP 132/84' },
        { id: 'OPD-002', token: 'T-102', patientId: 'PAT-1002', doctorId: 'DOC-002', department: 'Neurology', visitType: 'Appointment', arrivalTime: '10:15 AM', status: 'Waiting', date: today, notes: 'Reports migraine aura' },
        { id: 'OPD-003', token: 'T-103', patientId: 'PAT-1010', doctorId: 'DOC-005', department: 'General Medicine', visitType: 'Walk-in', arrivalTime: '10:42 AM', status: 'Waiting', date: today, notes: 'Mild fever and fatigue' },
        { id: 'OPD-004', token: 'T-104', patientId: 'PAT-1005', doctorId: 'DOC-004', department: 'Pediatrics', visitType: 'Appointment', arrivalTime: '08:55 AM', status: 'Completed', date: today, notes: 'Cleared, prescribed inhaler' }
      ],
      beds: [
        { id: 'BED-101', ward: 'General Ward', room: 'G-101', bedNo: 'B1', status: 'Occupied', patientId: 'PAT-1003' },
        { id: 'BED-102', ward: 'General Ward', room: 'G-101', bedNo: 'B2', status: 'Available', patientId: null },
        { id: 'BED-103', ward: 'General Ward', room: 'G-102', bedNo: 'B1', status: 'Available', patientId: null },
        { id: 'BED-104', ward: 'General Ward', room: 'G-102', bedNo: 'B2', status: 'Available', patientId: null },
        { id: 'BED-201', ward: 'ICU', room: 'ICU-01', bedNo: 'I1', status: 'Occupied', patientId: 'PAT-1007' },
        { id: 'BED-202', ward: 'ICU', room: 'ICU-01', bedNo: 'I2', status: 'Available', patientId: null },
        { id: 'BED-203', ward: 'ICU', room: 'ICU-02', bedNo: 'I3', status: 'Available', patientId: null },
        { id: 'BED-301', ward: 'Private Suite', room: 'P-301', bedNo: 'P1', status: 'Occupied', patientId: 'PAT-1001' },
        { id: 'BED-302', ward: 'Private Suite', room: 'P-302', bedNo: 'P1', status: 'Available', patientId: null },
        { id: 'BED-303', ward: 'Private Suite', room: 'P-303', bedNo: 'P1', status: 'Available', patientId: null },
        { id: 'BED-401', ward: 'Maternity', room: 'M-401', bedNo: 'M1', status: 'Available', patientId: null },
        { id: 'BED-402', ward: 'Maternity', room: 'M-402', bedNo: 'M1', status: 'Available', patientId: null }
      ],
      admissions: [
        { id: 'ADM-5001', patientId: 'PAT-1003', doctorId: 'DOC-003', ward: 'General Ward', room: 'G-101', bedId: 'BED-101', admissionDate: todayStr(-5), dischargeDate: '', diagnosis: 'Acute Knee Osteoarthritis & Glycemic Control', status: 'Admitted' },
        { id: 'ADM-5002', patientId: 'PAT-1007', doctorId: 'DOC-001', ward: 'ICU', room: 'ICU-01', bedId: 'BED-201', admissionDate: todayStr(-3), dischargeDate: '', diagnosis: 'Atrial Fibrillation Monitoring', status: 'Admitted' },
        { id: 'ADM-5003', patientId: 'PAT-1001', doctorId: 'DOC-001', ward: 'Private Suite', room: 'P-301', bedId: 'BED-301', admissionDate: yesterday, dischargeDate: '', diagnosis: 'Hypertensive Crisis Observation', status: 'Admitted' },
        { id: 'ADM-5004', patientId: 'PAT-1005', doctorId: 'DOC-004', ward: 'General Ward', room: 'G-102', bedId: 'BED-103', admissionDate: todayStr(-9), dischargeDate: todayStr(-6), diagnosis: 'Acute Bronchitis', status: 'Discharged' }
      ],
      medicines: [
        { id: 'MED-001', name: 'Amoxicillin 500mg', category: 'Antibiotic', manufacturer: 'Pfizer', batch: 'AMX-904', quantity: 240, purchasePrice: 0.40, sellingPrice: 1.20, expiryDate: '2027-08-15', supplier: 'MedSupply Corp' },
        { id: 'MED-002', name: 'Atorvastatin 20mg', category: 'Cardiovascular', manufacturer: 'Novartis', batch: 'ATV-312', quantity: 14, purchasePrice: 0.80, sellingPrice: 2.50, expiryDate: '2027-05-20', supplier: 'Apex Pharma' },
        { id: 'MED-003', name: 'Metformin 500mg', category: 'Antidiabetic', manufacturer: 'Merck', batch: 'MET-771', quantity: 320, purchasePrice: 0.25, sellingPrice: 0.90, expiryDate: '2027-11-30', supplier: 'MedSupply Corp' },
        { id: 'MED-004', name: 'Paracetamol 650mg', category: 'Analgesic', manufacturer: 'GSK', batch: 'PCM-118', quantity: 480, purchasePrice: 0.10, sellingPrice: 0.45, expiryDate: '2028-02-10', supplier: 'Global Health Dist.' },
        { id: 'MED-005', name: 'Omeprazole 20mg', category: 'Gastrointestinal', manufacturer: 'AstraZeneca', batch: 'OMP-502', quantity: 12, purchasePrice: 0.55, sellingPrice: 1.75, expiryDate: todayStr(20), supplier: 'Apex Pharma' },
        { id: 'MED-006', name: 'Albuterol Inhaler', category: 'Respiratory', manufacturer: 'Cipla', batch: 'ALB-209', quantity: 45, purchasePrice: 6.50, sellingPrice: 15.00, expiryDate: '2027-09-01', supplier: 'Global Health Dist.' },
        { id: 'MED-007', name: 'Lisinopril 10mg', category: 'Cardiovascular', manufacturer: 'Sanofi', batch: 'LIS-640', quantity: 8, purchasePrice: 0.45, sellingPrice: 1.40, expiryDate: '2027-04-12', supplier: 'MedSupply Corp' },
        { id: 'MED-008', name: 'Ceftriaxone 1g Inj', category: 'Antibiotic', manufacturer: 'Roche', batch: 'CEF-883', quantity: 65, purchasePrice: 3.20, sellingPrice: 8.50, expiryDate: todayStr(15), supplier: 'Apex Pharma' }
      ],
      pharmacySales: [
        { id: 'PS-3001', invoiceNo: 'PHM-1001', patientName: 'Jameson Carter', items: [{ medicineId: 'MED-002', name: 'Atorvastatin 20mg', qty: 10, price: 2.50 }], total: 25.00, date: yesterday },
        { id: 'PS-3002', invoiceNo: 'PHM-1002', patientName: 'Ethan Brooks', items: [{ medicineId: 'MED-006', name: 'Albuterol Inhaler', qty: 1, price: 15.00 }], total: 15.00, date: today }
      ],
      labTests: [
        { id: 'LAB-4001', patientId: 'PAT-1001', doctorId: 'DOC-001', testName: 'Complete Blood Count (CBC)', category: 'CBC', date: today, status: 'Completed', result: 'WBC: 6.8 x10^9/L, RBC: 4.9 x10^12/L, Hgb: 14.2 g/dL, Platelets: 245 x10^9/L (Normal)', remarks: 'Within normal reference range.' },
        { id: 'LAB-4002', patientId: 'PAT-1003', doctorId: 'DOC-005', testName: 'Fasting Blood Sugar & HbA1c', category: 'Blood Sugar', date: today, status: 'Processing', result: '', remarks: 'Sample in analyzer.' },
        { id: 'LAB-4003', patientId: 'PAT-1006', doctorId: 'DOC-005', testName: 'Thyroid Profile (T3, T4, TSH)', category: 'Thyroid Test', date: today, status: 'Sample Collected', result: '', remarks: 'Fasting morning sample collected.' },
        { id: 'LAB-4004', patientId: 'PAT-1007', doctorId: 'DOC-001', testName: 'Lipid Profile', category: 'Lipid Profile', date: yesterday, status: 'Completed', result: 'Total Chol: 215 mg/dL, LDL: 138 mg/dL, HDL: 44 mg/dL, Triglycerides: 165 mg/dL', remarks: 'Borderline high LDL; dietary counseling advised.' },
        { id: 'LAB-4005', patientId: 'PAT-1004', doctorId: 'DOC-006', testName: 'Routine Urine Analysis', category: 'Urine Test', date: today, status: 'Pending', result: '', remarks: 'Awaiting patient sample.' }
      ],
      invoices: [
        { id: 'INV-8001', invoiceNo: 'INV-2026-001', patientId: 'PAT-1001', date: today, consultationFee: 180, labCharges: 65, medicineCharges: 25, admissionCharges: 250, otherCharges: 0, discount: 20, taxPercent: 5, paidAmount: 525, paymentMethod: 'Card', status: 'Paid', notes: 'Cardiology consult + CBC + Private room deposit' },
        { id: 'INV-8002', invoiceNo: 'INV-2026-002', patientId: 'PAT-1003', date: yesterday, consultationFee: 170, labCharges: 80, medicineCharges: 45, admissionCharges: 600, otherCharges: 50, discount: 0, taxPercent: 5, paidAmount: 500, paymentMethod: 'UPI', status: 'Partially Paid', notes: 'IPD running bill' },
        { id: 'INV-8003', invoiceNo: 'INV-2026-003', patientId: 'PAT-1005', date: today, consultationFee: 120, labCharges: 0, medicineCharges: 15, admissionCharges: 0, otherCharges: 0, discount: 0, taxPercent: 5, paidAmount: 141.75, paymentMethod: 'Cash', status: 'Paid', notes: 'Pediatric OPD & Inhaler' },
        { id: 'INV-8004', invoiceNo: 'INV-2026-004', patientId: 'PAT-1007', date: twoDaysAgo, consultationFee: 180, labCharges: 95, medicineCharges: 60, admissionCharges: 950, otherCharges: 120, discount: 50, taxPercent: 5, paidAmount: 0, paymentMethod: 'Bank Transfer', status: 'Pending', notes: 'ICU admission & cardiac panel' },
        { id: 'INV-8005', invoiceNo: 'INV-2026-005', patientId: 'PAT-1002', date: today, consultationFee: 200, labCharges: 0, medicineCharges: 0, admissionCharges: 0, otherCharges: 0, discount: 0, taxPercent: 5, paidAmount: 0, paymentMethod: 'Card', status: 'Pending', notes: 'Neurology consultation' }
      ],
      staff: [
        { id: 'STF-001', name: 'Sarah Jenkins, RN', category: 'Nurses', department: 'ICU', phone: '+1 (555) 601-1001', email: 's.jenkins@hospital.com', shift: 'Morning (07:00 - 15:00)', joinDate: '2021-03-15', status: 'Active' },
        { id: 'STF-002', name: 'Clara Jenkins', category: 'Receptionists', department: 'General Medicine', phone: '+1 (555) 601-1002', email: 'reception@hospital.com', shift: 'Morning (08:00 - 16:00)', joinDate: '2022-07-01', status: 'Active' },
        { id: 'STF-003', name: 'Nolan Patel', category: 'Pharmacists', department: 'Emergency', phone: '+1 (555) 601-1003', email: 'pharmacy@hospital.com', shift: 'Day (09:00 - 18:00)', joinDate: '2020-11-10', status: 'Active' },
        { id: 'STF-004', name: 'Maya Alvarez', category: 'Lab Technicians', department: 'Radiology', phone: '+1 (555) 601-1004', email: 'm.alvarez@hospital.com', shift: 'Morning (07:30 - 15:30)', joinDate: '2023-01-20', status: 'Active' },
        { id: 'STF-005', name: 'Kevin O\'Brien', category: 'Ward Staff', department: 'Orthopedics', phone: '+1 (555) 601-1005', email: 'k.obrien@hospital.com', shift: 'Night (22:00 - 06:00)', joinDate: '2022-04-12', status: 'Active' },
        { id: 'STF-006', name: 'Rachel Green', category: 'Administrators', department: 'Cardiology', phone: '+1 (555) 601-1006', email: 'r.green@hospital.com', shift: 'Day (09:00 - 17:00)', joinDate: '2019-08-05', status: 'Active' }
      ],
      emergencies: [
        { id: 'EMG-9001', patientName: 'Daniel Kowalski', age: 41, gender: 'Male', phone: '+1 (555) 401-2009', complaint: 'Severe lower back trauma & motor weakness after fall', doctorId: 'DOC-007', priority: 'Critical', status: 'In Treatment', arrivalTime: '08:40 AM', date: today, vitals: 'BP 95/60, HR 118, SpO2 94%' },
        { id: 'EMG-9002', patientName: 'Harold Benson', age: 62, gender: 'Male', phone: '+1 (555) 777-2311', complaint: 'Acute chest tightness & diaphoresis', doctorId: 'DOC-001', priority: 'Critical', status: 'Stabilized', arrivalTime: '09:15 AM', date: today, vitals: 'BP 148/92, HR 102, SpO2 96%' },
        { id: 'EMG-9003', patientName: 'Chloe Diaz', age: 19, gender: 'Female', phone: '+1 (555) 777-8842', complaint: 'Right ankle sprain / suspected fracture', doctorId: 'DOC-003', priority: 'Medium', status: 'Waiting Triage', arrivalTime: '10:05 AM', date: today, vitals: 'BP 118/76, HR 82, SpO2 99%' }
      ],
      prescriptions: [
        { id: 'RX-7001', patientId: 'PAT-1001', doctorId: 'DOC-001', date: today, diagnosis: 'Hypertension & Dyslipidemia', medicines: 'Atorvastatin 20mg (1x0x1), Lisinopril 10mg (1x0x0)', notes: 'Low sodium diet, review in 2 weeks.' },
        { id: 'RX-7002', patientId: 'PAT-1005', doctorId: 'DOC-004', date: today, diagnosis: 'Reactive Airway / Bronchitis', medicines: 'Albuterol Inhaler (2 puffs PRN), Paracetamol 650mg (SOS)', notes: 'Avoid cold exposure.' }
      ],
      activityLogs: [
        { id: 'LOG-001', timestamp: nowIso(), user: 'Dr. Evelyn Vance', module: 'Patients', action: 'Patient created', details: 'Registered Olivia Jenkins (PAT-1010)' },
        { id: 'LOG-002', timestamp: nowIso(), user: 'Clara Jenkins', module: 'Appointments', action: 'Appointment booked', details: 'APT-2001 for Jameson Carter with Dr. Marcus Sterling' },
        { id: 'LOG-003', timestamp: nowIso(), user: 'Nolan Patel', module: 'Pharmacy', action: 'Medicine sold', details: 'Sold Albuterol Inhaler to Ethan Brooks (PHM-1002)' },
        { id: 'LOG-004', timestamp: nowIso(), user: 'Clara Jenkins', module: 'Billing', action: 'Invoice generated', details: 'INV-2026-001 ($525.00) marked Paid' }
      ]
    };
  }

  function initStorage() {
    if (!localStorage.getItem(KEYS.SEEDED)) {
      const seed = getSeedData();
      Object.keys(seed).forEach((k) => {
        const storageKey = KEYS[k.replace(/[A-Z]/g, (m) => '_' + m).toUpperCase()];
        if (storageKey) {
          localStorage.setItem(storageKey, JSON.stringify(seed[k]));
        }
      });
      localStorage.setItem(KEYS.SEEDED, 'true');
    }
  }

  function get(key, fallback = []) {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch (e) {
      console.error('Storage parse error for', key, e);
      return fallback;
    }
  }

  function set(key, value) {
    localStorage.setItem(key, JSON.stringify(value));
  }

  function getAll(key) {
    return get(key, []);
  }

  function getById(key, id) {
    return getAll(key).find((item) => item.id === id) || null;
  }

  function generateId(key, prefix, startNum = 1001) {
    const items = getAll(key);
    let max = startNum - 1;
    items.forEach((item) => {
      if (item.id && item.id.startsWith(prefix + '-')) {
        const num = parseInt(item.id.split('-')[1], 10);
        if (!isNaN(num) && num > max) max = num;
      }
    });
    return `${prefix}-${max + 1}`;
  }

  function insert(key, record) {
    const items = getAll(key);
    items.unshift(record);
    set(key, items);
    return record;
  }

  function update(key, id, patch) {
    const items = getAll(key);
    const idx = items.findIndex((i) => i.id === id);
    if (idx === -1) return null;
    items[idx] = { ...items[idx], ...patch };
    set(key, items);
    return items[idx];
  }

  function remove(key, id) {
    const items = getAll(key);
    const filtered = items.filter((i) => i.id !== id);
    set(key, filtered);
    return filtered.length !== items.length;
  }

  function addLog(action, details, module = 'System') {
    const session = get(KEYS.SESSION, null);
    const user = session ? session.name : 'System';
    const logs = getAll(KEYS.ACTIVITY_LOGS);
    logs.unshift({
      id: 'LOG-' + Date.now(),
      timestamp: nowIso(),
      user,
      module,
      action,
      details
    });
    if (logs.length > 100) logs.length = 100;
    set(KEYS.ACTIVITY_LOGS, logs);
  }

  function getSettings() {
    return get(KEYS.SETTINGS, getSeedData().settings);
  }

  function saveSettings(settings) {
    set(KEYS.SETTINGS, settings);
  }

  function resetDemoData() {
    Object.values(KEYS).forEach((k) => {
      if (k !== KEYS.SESSION && k !== KEYS.REMEMBER) {
        localStorage.removeItem(k);
      }
    });
    initStorage();
    addLog('Demo data reset', 'All modules restored to default sample dataset', 'Settings');
  }

  function exportAllData() {
    const data = {};
    Object.entries(KEYS).forEach(([name, key]) => {
      if (key !== KEYS.SESSION) {
        data[name] = get(key, null);
      }
    });
    return data;
  }

  function importAllData(data) {
    if (!data || typeof data !== 'object') throw new Error('Invalid backup JSON');
    Object.entries(KEYS).forEach(([name, key]) => {
      if (key !== KEYS.SESSION && data[name] !== undefined && data[name] !== null) {
        set(key, data[name]);
      }
    });
    localStorage.setItem(KEYS.SEEDED, 'true');
    addLog('Data imported', 'Restored hospital database from JSON backup', 'Settings');
  }

  initStorage();

  window.HMSStorage = {
    KEYS,
    todayStr,
    get,
    set,
    getAll,
    getById,
    generateId,
    insert,
    update,
    remove,
    addLog,
    getSettings,
    saveSettings,
    resetDemoData,
    exportAllData,
    importAllData
  };
})(window);
