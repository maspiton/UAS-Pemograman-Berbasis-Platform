import { useEffect, useState } from "react";
import { authApi } from "../services/authService.js";
import { validateAuthForm } from "../utils/validators.js";

const paths = {
  login: "/",
  register: "/register",
  forgot: "/forgot-password",
  reset: "/reset-password",
};
const currentPage = () =>
  Object.keys(paths).find((key) => paths[key] === window.location.pathname) ||
  "login";

export default function useAuth() {
  const [page, setPage] = useState(currentPage);
  const [role, setRole] = useState("mahasiswa");
  const [loading, setLoading] = useState(false);
  const [sessionLoading, setSessionLoading] = useState(true);
  const [user, setUser] = useState(null);
  const [status, setStatus] = useState(null);
  const [errors, setErrors] = useState({});

  function navigate(next) {
    window.history.pushState({}, "", paths[next]);
    setPage(next);
    setStatus(null);
    setErrors({});
  }
  useEffect(() => {
    const pop = () => {
      setPage(currentPage());
      setErrors({});
      setStatus(null);
    };
    window.addEventListener("popstate", pop);
    let active = true;
    authApi("me", null, "GET")
      .then((data) => {
        if (active) setUser(data.user);
      })
      .catch(() => {})
      .finally(() => {
        if (active) setSessionLoading(false);
      });
    return () => {
      active = false;
      window.removeEventListener("popstate", pop);
    };
  }, []);

  async function submit(event) {
    event.preventDefault();
    setErrors({});
    setStatus(null);
    const values = Object.fromEntries(new FormData(event.currentTarget));
    const invalid = validateAuthForm(page, values);
    if (Object.keys(invalid).length) {
      setErrors(invalid);
      document.getElementById(Object.keys(invalid)[0])?.focus();
      return;
    }
    setLoading(true);
    try {
      if (page === "login")
        setUser(
          (
            await authApi("login", {
              ...values,
              role,
              remember: values.remember === "on",
            })
          ).user,
        );
      if (page === "register") {
        await authApi("register", values);
        navigate("login");
        setStatus({
          success: true,
          message:
            "Akun Mahasiswa berhasil dibuat. Silakan masuk dengan email dan kata sandi Anda.",
        });
      }
      if (page === "forgot")
        setStatus({
          success: true,
          message: (await authApi("forgot-password", { ...values, role })).message,
        });
      if (page === "reset") {
        await authApi("reset-password", {
          ...values,
          token: new URLSearchParams(window.location.search).get("token"),
        });
        setUser(null);
        navigate("login");
        setStatus({
          success: true,
          message: "Kata sandi berhasil diperbarui. Silakan masuk kembali.",
        });
      }
    } catch (error) {
      setStatus({ success: false, message: error.message });
      setErrors(error.fields || {});
    } finally {
      setLoading(false);
    }
  }
  async function logout() {
    setLoading(true);
    setStatus(null);
    try {
      await authApi("logout", {});
      setUser(null);
      navigate("login");
    } catch (error) {
      setStatus({ success: false, message: error.message });
    } finally {
      setLoading(false);
    }
  }
  function selectRole(next) {
    setRole(next);
    setStatus(null);
  }
  return {
    page,
    role,
    loading,
    sessionLoading,
    user,
    status,
    errors,
    navigate,
    submit,
    logout,
    selectRole,
  };
}
