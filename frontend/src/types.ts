
export enum UserRole {
  PUBLIC = 'PUBLIC',
  PATIENT = 'PATIENT',
  DOCTOR = 'DOCTOR',
  ADMIN = 'ADMIN',
  COUNTER = 'COUNTER',
  STAFF = 'STAFF'
}

export interface User {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  avatar?: string;
  specialty?: string; // For doctors
  department?: string; // For doctors
  experience?: string; // For doctors
  fee?: number; // For doctors
  salary?: number; // Admin controlled for staff
  staffType?: string; // Receptionist, Nurse, Manager, Cleaner, etc.
  availableDays?: string[]; // e.g., ['Monday', 'Wednesday']
  workingHours?: { start: string, end: string }; // e.g., { start: '09:00', end: '17:00' }
  weeklySchedule?: WeeklySchedule;
  availability?: Record<string, string[]>; // Date (YYYY-MM-DD) -> Array of available time slots (HH:MM)
  patientProfile?: PatientProfileDetails;
  patientId?: string | null;
  medicalRegistrationNumber?: string | null;
  registrationCouncil?: string | null;
  qualification?: string | null;
  isActive?: boolean;
}

export interface AttendanceRecord {
  id: string;
  employee: User;
  date: string;
  scheduledStart: string;
  scheduledEnd: string;
  checkedInAt: string | null;
  checkedOutAt: string | null;
  status: 'PRESENT' | 'LATE' | 'HALF_DAY' | 'ABSENT' | 'LEAVE' | 'HOLIDAY';
  lateMinutes: number;
  workedMinutes: number;
  adminNotes: string;
}

export interface LeaveRequest {
  id: string;
  employee: User;
  leaveType: string;
  startDate: string;
  endDate: string;
  reason: string;
  status: 'PENDING' | 'APPROVED' | 'REJECTED';
  createdAt: string;
}

export interface PrescriptionMedicine {
  name: string;
  strength: string;
  dosageForm: string;
  dose: string;
  frequency: string;
  duration: string;
  foodInstructions: string;
  notes: string;
}

export interface Prescription {
  id: string;
  prescriptionNumber: string;
  version: number;
  status: 'DRAFT' | 'FINALIZED' | 'SUPERSEDED' | 'NONE';
  appointmentId: string;
  appointmentReference?: string;
  patient: User;
  doctor: User;
  appointmentDate?: string;
  department?: string;
  symptoms?: string;
  observations?: string;
  diagnosis?: string;
  advice?: string;
  followUpDate?: string | null;
  finalizedAt?: string | null;
  medicines?: PrescriptionMedicine[];
  tests?: Array<{ name: string; instructions: string }>;
}

export type WeekDayName = 'Sunday' | 'Monday' | 'Tuesday' | 'Wednesday' | 'Thursday' | 'Friday' | 'Saturday';

export interface WeeklyTimeWindow {
  start: string;
  end: string;
}

export type WeeklySchedule = Partial<Record<WeekDayName, WeeklyTimeWindow[]>>;

export interface PatientProfileDetails {
  address: string;
  nativePlace?: string;
  phoneNo: string;
  age?: number | null;
  gender?: string;
  profession: string;
  isMarried: boolean;
  hasChildren: boolean;
  annualIncomeRange: string;
  religion: string;
  iskconVisited: boolean;
  iskconVisitFrequency: string;
  chantsHareKrishna: boolean;
  mahamantraRounds: number | null;
  prabhupadaBooks: {
    small: string;
    medium: string;
    big: string;
  };
}

export interface PatientRegistrationPayload extends PatientProfileDetails {
  name: string;
  email: string;
  password: string;
  acceptPolicies?: boolean;
  avatar?: string;
}

export interface TimeSlot {
  time: string;
  isAvailable: boolean;
  isBooked?: boolean;
}

export interface Department {
  id: string;
  name: string;
  icon: string;
  description: string;
  baseFee: number;
  location: string;
  tokenPrefix: string;
}

export interface DentalProcedure { department:string; id:string; name:string; description:string; charge:number; isActive:boolean; }

export interface Appointment {
  procedureCharges?: Array<{procedureId:string;name:string;charge:number}>;
  procedureTotal?: number;
  collectedAmount?: number;
  balanceDue?: number;
  overpaidAmount?: number;
  id: string;
  patientId: string;
  patientName: string;
  patientMobile?: string;
  patientAge?: number | null;
  patientGender?: string;
  doctorId: string;
  doctorName: string;
  department: string;
  date: string; // Format: YYYY-MM-DD
  time: string; // Format: HH:MM
  fee: number;
  baseConsultationFee?: number;
  concessionPercent?: number;
  concessionAmount?: number;
  concessionReason?: string;
  doctorSharePercent?: number;
  doctorShareAmount?: number;
  recordedAfterService?: boolean;
  historicalEntryReason?: string;
  tokenNumber?: string;
  followUpOf?: string | null;
  isFreeFollowUp?: boolean;
  rescheduledFrom?: string | null;
  rescheduleReason?: string;
  rescheduledAt?: string | null;
  status: 'Upcoming' | 'CheckedIn' | 'InConsultation' | 'Completed' | 'Cancelled' | 'NoShow' | 'Rescheduled';
  paymentId: string;
  paymentStatus?: string;
  paymentMethod?: string;
  paymentReference?: string;
  paymentRecordedAt?: string | null;
  cancellationReason?: string;
  cancelledAt?: string | null;
  refundStatus?: string;
  refundMethod?: string;
  refundAmount?: number;
  refundReference?: string;
  refundNotes?: string;
}

export interface Feedback {
  id: string;
  patientName: string;
  rating: number;
  comment: string;
  date: string;
}

export interface LabRegistration {
  id: string;
  name: string;
  age?: number | null;
  gender: string;
  phoneNo: string;
  address: string;
  nativePlace: string;
  patientId?: string | null;
  patientUserId?: string | null;
  departmentId?: string | null;
  departmentName?: string | null;
  tokenNumber: string;
  isFreeCamp: boolean;
  campId?: string | null;
  campName?: string | null;
  campAppointment?: { doctor: string; date: string; time: string; token: string; status: string } | null;
  time: string;
  fee: number;
  createdAt: string;
}

export interface PayrollRecord {
  id: string;
  employeeId: string;
  employeeName: string;
  employeeRole: string;
  month: string;
  amount: number;
  status: 'PENDING' | 'PAID';
  paymentDate?: string | null;
  paymentMethod?: string;
  reference?: string;
  remarks?: string;
  confirmedBy?: string | null;
  confirmedAt?: string | null;
}

export interface CampSession {
  doctorId: string;
  start: string;
  end: string;
  interval: number;
}

export interface FreeCamp {
  doctorSchedule: CampSession[];
  id: string;
  name: string;
  date: string;
  location: string;
  capacity?: number | null;
  isActive: boolean;
  status: 'DRAFT' | 'OPEN' | 'CLOSED' | 'CANCELLED';
  registrationCount: number;
  departments: Department[];
  departmentStats: Array<{ departmentId: string; departmentName: string; patientCount: number }>;
}

export interface PatientLookupResult {
  userId: string;
  patientId: string;
  name: string;
  phoneNo: string;
  address: string;
  age?: number | null;
  gender: string;
  nativePlace: string;
  exactMatch: boolean;
}
