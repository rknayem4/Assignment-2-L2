interface IRegisterUser {
  name: string;
  email: string;
  password: string;
  role?: string;
}

interface ILoginUser {
  email: string;
  password: string;
}
