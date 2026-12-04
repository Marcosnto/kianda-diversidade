import { getUserEmailConfirmationState } from "@workspace/db/users";
import { Separator } from "@workspace/ui/components/separator";
import {
  SidebarInset,
  SidebarProvider,
  SidebarTrigger,
} from "@workspace/ui/components/sidebar";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AppSidebar } from "@/components/app-sidebar";
import { PanelBreadcrumb } from "@/components/panel-breadcrumb";
import {
  getAuthorizationContext,
  getPrimaryRole,
  hasAnyPermission,
  hasPermission,
  hasRole,
  PERMISSIONS,
} from "@/lib/authorization";
import { getCurrentDatabaseUser } from "@/lib/current-user";
import { getPanelUrl } from "@/lib/panel-url";
import { EmailConfirmationBanner } from "./email-confirmation-banner";

export const metadata: Metadata = {
  title: "Painel Kianda Diversidade",
  description: "Dashboard relacionado ao site Kianda Diversidade",
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const authorization = await getAuthorizationContext();
  if (!authorization) redirect(`${getPanelUrl()}/auth/login`);

  const user = await getCurrentDatabaseUser();
  const confirmation = await getUserEmailConfirmationState(user.id);
  const isAdministrator = hasRole(authorization, "administrator");

  // Bloqueio total: sem e-mail cadastrado ou sem confirmação, o painel fica
  // inacessível. Administradores ficam isentos para não travar a gestão do
  // site caso o envio de e-mails esteja indisponível.
  const needsEmailStep = Boolean(
    confirmation && (!confirmation.hasEmail || !confirmation.isConfirmed),
  );

  if (needsEmailStep && !isAdministrator) {
    redirect("/confirmar-email/pendente");
  }

  const role = getPrimaryRole(authorization);
  const roleLabel = role
    ? {
        administrator: "Administrador",
        author: "Autor",
        patient: "Paciente",
      }[role]
    : "Sem perfil";
  const userData = {
    name: user.name,
    email: user.email || "E-mail não informado",
    avatar: user.picture || "/avatars/shadcn.jpg",
  };

  return (
    <SidebarProvider>
      <AppSidebar
        user={userData}
        access={{
          roleLabel,
          canReadArticles: hasAnyPermission(authorization, [
            PERMISSIONS.readOwnArticles,
            PERMISSIONS.readAnyArticles,
          ]),
          canCreateArticles: hasPermission(
            authorization,
            PERMISSIONS.createArticles,
          ),
          canManageSite: hasPermission(authorization, PERMISSIONS.manageSite),
          canReadUsers: hasPermission(authorization, PERMISSIONS.readUsers),
          isPatient: hasRole(authorization, "patient"),
        }}
      />
      <SidebarInset className="px-4">
        <header className="flex h-16 shrink-0 items-center gap-2 transition-[width,height] ease-linear group-has-data-[collapsible=icon]/sidebar-wrapper:h-12">
          <div className="flex items-center gap-2">
            <SidebarTrigger className="-ml-1" />
            <Separator
              orientation="vertical"
              className="mr-2 data-[orientation=vertical]:h-4"
            />
            <PanelBreadcrumb />
          </div>
          {/* <div className="ml-auto flex items-center gap-2">
						<ThemeToggle />
					</div> */}
        </header>
        {needsEmailStep && confirmation?.email && (
          <div className="pt-4">
            <EmailConfirmationBanner
              email={confirmation.email}
              userId={user.id}
            />
          </div>
        )}
        {children}
      </SidebarInset>
    </SidebarProvider>
  );
}
