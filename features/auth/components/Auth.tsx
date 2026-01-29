import AuthenticateForm from "./AuthenticateForm";
import { Lock } from "lucide-react";

const Auth = () => {
  return (
    <div className="flex justify-center items-center flex-col h-full mx-auto w-full max-w-sm space-y-8">
      <div className="flex flex-col items-center space-y-4 text-center">
        <div className="p-3 bg-primary/10 rounded-full">
          <Lock className="w-8 h-8 text-primary" />
        </div>
        <div className="space-y-2">
          <h1 className="text-3xl font-bold tracking-tight bg-linear-to-br from-foreground to-default-500 bg-clip-text text-transparent">
            Welcome Back
          </h1>
          <p className="text-default-500 text-sm">
            Enter your secure API key to continue
          </p>
        </div>
      </div>
      <AuthenticateForm />
    </div>
  );
};

export default Auth;
