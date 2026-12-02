interface IUserInt {
  id: number;
  email: string;
  role: string;
  iat: number;
  exp: number;
}
export default IUserInt;

export interface IJwtPayload {
  id: number;
  role: "organizer" | "attendee";
}
