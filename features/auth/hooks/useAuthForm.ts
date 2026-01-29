import { AuthenticateFormValues, authenticateSchema } from "@/schema/authSchema";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";

export const useAuthForm = {
  useAuthenticateForm: () => {
    return useForm<AuthenticateFormValues>({
      resolver: zodResolver(authenticateSchema),
      defaultValues: {
        apiKey: "",
      },
    });
  },
};
