import { apiRequest } from "@/lib/api-client";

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
const STUDENT_ID_MAP_KEY = "challange_legacy_student_id_map";

export async function getStudents(): Promise<StudentEntry[]> {
  const { students } = await apiRequest<{ students: StudentEntry[] }>("/api/students");
  if (typeof window === "undefined") return students;
  try {
    const raw = window.localStorage.getItem(STUDENTS_KEY);
    const legacy = raw ? JSON.parse(raw) as StudentEntry[] : [];
    if (!Array.isArray(legacy) || !legacy.length) return students;
    const known = new Set(students.map((student) => student.admissionNo.trim().toLowerCase()));
    const idMap = JSON.parse(window.localStorage.getItem(STUDENT_ID_MAP_KEY) ?? "{}") as Record<string, number>;
    const imported = new Set<number>();
    const merged = [...students];
    for (const item of legacy) {
      if (!item || !item.admissionNo) continue;
      const existing = students.find((student) => student.admissionNo.trim().toLowerCase() === item.admissionNo.trim().toLowerCase());
      if (existing) { idMap[String(item.id)] = existing.id; imported.add(item.id); continue; }
      try {
        const saved = await addStudent({ name: item.name, phoneNumber: item.phoneNumber ?? "", studentClass: item.studentClass, admissionNo: item.admissionNo, roles: item.roles ?? [] });
        merged.push(saved);
        known.add(item.admissionNo.trim().toLowerCase());
        idMap[String(item.id)] = saved.id;
        imported.add(item.id);
      } catch { /* Keep failed imports in localStorage to retry later. */ }
    }
    const remaining = legacy.filter((item) => !imported.has(item.id));
    if (remaining.length) window.localStorage.setItem(STUDENTS_KEY, JSON.stringify(remaining));
    else window.localStorage.removeItem(STUDENTS_KEY);
    window.localStorage.setItem(STUDENT_ID_MAP_KEY, JSON.stringify(idMap));
    return merged;
  } catch {
    return students;
  }
}

export async function addStudent(entry: {
  name: string; phoneNumber: string; studentClass: string; admissionNo: string; roles?: string[];
}): Promise<StudentEntry> {
  const result = await apiRequest<{ student: StudentEntry }>("/api/students", { method: "POST", body: JSON.stringify(entry) });
  return result.student;
}

export async function removeStudent(id: number): Promise<StudentEntry[]> {
  await apiRequest<{ deleted: number }>(`/api/students/${id}`, { method: "DELETE" });
  return getStudents();
}

export async function updateStudentRoles(id: number, roles: string[]): Promise<StudentEntry[]> {
  await apiRequest<{ student: StudentEntry }>(`/api/students/${id}/roles`, { method: "PUT", body: JSON.stringify({ roles }) });
  return getStudents();
}
