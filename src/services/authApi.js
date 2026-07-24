import axios from "axios";
import { API_BASE_URL } from "./movieApi";

export const authApi = {
  async login(credentials) {
    const response = await axios.post(`${API_BASE_URL}/auth.php`, {
      action: "login",
      username: credentials.username,
      password: credentials.password,
    });

    return response.data.data;
  },

  async signup(credentials) {
    const response = await axios.post(`${API_BASE_URL}/auth.php`, {
      action: "signup",
      username: credentials.username,
      password: credentials.password,
    });

    return response.data.data;
  },
};
