import {useClientConfig} from '#src/Hooks/Server/useClientConfig';

/**
 * The dining menu content base URL the server's client config provides. `baseUrl` is undefined when the server offers
 * none, which means dining menus are unavailable on it. `isLoading` is true until the config has answered; `refetch` asks again.
 */
export const useMenuContentBaseUrl = () => {
  const {data, isLoading, refetch} = useClientConfig();
  const baseUrl = data?.spec.menuContentBaseUrl?.trim() || undefined;
  return {baseUrl, isLoading, refetch};
};
