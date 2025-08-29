// models/user.model.ts
export interface User {
  id?: string;
  firstName: string;
  lastName: string;
  name: string; // Optional for backward compatibility
  email: string;
  role: 'admin' | 'responsable' | 'alternant';
  createdAt?: Date;
}