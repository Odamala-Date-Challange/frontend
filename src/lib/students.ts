export interface StudentEntry {
  id: number;
  admissionNo: string;
  name: string;
  phoneNumber?: string;
  studentClass: string;
  roles?: string[];
  createdAt: string;
}

const STUDENTS_KEY = "challange_students";

export function getStudents(): StudentEntry[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(STUDENTS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as StudentEntry[]) : [];
  } catch {
    return [];
  }
}

export function addStudent(entry: {
  name: string;
  phoneNumber: string;
  studentClass: string;
  admissionNo: string;
}): StudentEntry {
  const existing = getStudents();
  const nextId =
    existing.length > 0 ? Math.max(...existing.map((s) => s.id)) + 1 : 1;
  const created: StudentEntry = {
    id: nextId,
    name: entry.name,
    phoneNumber: entry.phoneNumber,
    studentClass: entry.studentClass,
    admissionNo: entry.admissionNo,
    createdAt: new Date().toISOString(),
  };
  if (typeof window !== "undefined") {
    window.localStorage.setItem(
      STUDENTS_KEY,
      JSON.stringify([created, ...existing])
    );
  }
  return created;
}

export function removeStudent(id: number): StudentEntry[] {
  const updated = getStudents().filter((s) => s.id !== id);
  if (typeof window !== "undefined") {
    window.localStorage.setItem(STUDENTS_KEY, JSON.stringify(updated));
  }
  return updated;
}

export function updateStudentRoles(
  id: number,
  roles: string[]
): StudentEntry[] {
  const updated = getStudents().map((s) =>
    s.id === id ? { ...s, roles } : s
  );
  if (typeof window !== "undefined") {
    window.localStorage.setItem(STUDENTS_KEY, JSON.stringify(updated));
  }
  return updated;
}
