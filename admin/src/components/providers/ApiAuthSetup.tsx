import { useEffect, type ReactNode } from "react";
import { useAuth0 } from "@auth0/auth0-react";
import { apiClient } from "../../api/axiosClient";

interface ApiAuthSetupProps {
  children: ReactNode;
}

export function ApiAuthSetup({ children }: ApiAuthSetupProps) {
  const { getAccessTokenSilently, isAuthenticated } = useAuth0();

  useEffect(() => {
    const interceptorId = apiClient.interceptors.request.use(async (config) => {
      if (isAuthenticated) {
        const token = await getAccessTokenSilently();

        config.headers.Authorization = `Bearer ${token}`;
      }

      return config;
    });

    return () => {
      apiClient.interceptors.request.eject(interceptorId);
    };
  }, [getAccessTokenSilently, isAuthenticated]);

  return <>{children}</>;
}
