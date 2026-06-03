import { redirect } from "next/navigation";

export default function Home() {
  // Redirigir a la primera lección por defecto
  redirect("/learn/hello-world");
}
