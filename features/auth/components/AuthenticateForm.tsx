import { useState, useCallback } from "react";
import { Button } from "@heroui/button";
import { Input } from "@heroui/react";
import { Eye, EyeOff, LogIn } from "lucide-react";
import { useAuthForm } from "../hooks/useAuthForm";
import { AuthenticateFormValues } from "@/schema/authSchema";

const AuthenticateForm = () => {
  const [isVisible, setIsVisible] = useState(false);
  const toggleVisibility = useCallback(
    () => setIsVisible(!isVisible),
    [isVisible],
  );
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useAuthForm.useAuthenticateForm();

  const onSubmit = (data: AuthenticateFormValues) => {
    console.log(data);
  };

  return (
    <form
      id="authenticate-form"
      className="flex flex-col gap-6 w-full"
      onSubmit={handleSubmit(onSubmit)}
    >
      <Input
        label="API Key"
        type={isVisible ? "text" : "password"}
        placeholder="Enter your API key"
        labelPlacement="outside"
        size="md"
        endContent={
          <button
            className="focus:outline-none cursor-pointer"
            type="button"
            onClick={toggleVisibility}
            aria-label="toggle password visibility"
          >
            {isVisible ? (
              <EyeOff className="text-2xl text-default-400" size={20} />
            ) : (
              <Eye className="text-2xl text-default-400" size={20} />
            )}
          </button>
        }
        id={"apiKey"}
        {...register("apiKey")}
        autoComplete="off"
        isInvalid={!!errors.apiKey}
        errorMessage={errors.apiKey ? errors.apiKey.message : undefined}
      />

      <Button
        form="authenticate-form"
        color="primary"
        type="submit"
        className="w-full font-semibold shadow-md"
        endContent={<LogIn size={20} />}
      >
        Authenticate
      </Button>
    </form>
  );
};

export default AuthenticateForm;
