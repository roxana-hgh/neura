// SignUpPage.tsx
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import SignUpForm from "@/features/auth/components/SignUpForm";
import LoginSignUpLayout from "@/features/auth/components/LoginSignUpLayout";

function SignUpPage() {
  const { t } = useTranslation();
  return (
    <LoginSignUpLayout
      title={t("auth.signup.title")}
      subtitle={t("auth.signup.subtitle")}
      footer={
        <>
          {t("auth.signup.haveAccount")}
          <Link to="/login">{t("auth.signup.loginLink")}</Link>
        </>
      }
    >
      <SignUpForm />
    </LoginSignUpLayout>
  );
}

export default SignUpPage;