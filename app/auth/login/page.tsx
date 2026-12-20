import LoginClient from "@/app/auth/login/_component/LoginClient";
import { getSafeNextUrl } from "@/lib/utils/helperFunctions";
import React from "react";

const LoginPage = async ({
  searchParams,
}: {
  searchParams: Promise<{ next?: string | string[] }>;
}) => {
  const { next } = await searchParams;
  const safeNext = getSafeNextUrl(next);
  return <LoginClient nextUrl={safeNext} />;
};

export default LoginPage;
