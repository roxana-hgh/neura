// LoginPage.tsx
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import LoginForm from "@/features/auth/components/LoginForm";
import LoginSignUpLayout from "@/features/auth/components/LoginSignUpLayout";

function LoginPage() {
  const { t } = useTranslation();
  return (
    <LoginSignUpLayout
      title={t("auth.login.title")}
      subtitle={t("auth.login.subtitle")}
      footer={
        <>
          {t("auth.login.noAccount")}
          <Link to="/signup">{t("auth.login.signUpLink")}</Link>
        </>
      }
    >
      <LoginForm />
    </LoginSignUpLayout>
  );
}

export default LoginPage;