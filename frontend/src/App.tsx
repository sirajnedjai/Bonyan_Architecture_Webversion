import { Navigate, Route, Routes } from 'react-router-dom';
import { OfficeRoute } from './components/common/OfficeRoute';
import { AdminRoute } from './components/common/AdminRoute';
import { ClientRoute } from './components/common/ClientRoute';
import { OfficeEngineerRoute } from './components/common/OfficeEngineerRoute';
import { AdminLayout, AuthLayout, OfficeLayout, PublicLayout } from './layouts';
import { AdminVerificationDetailPage } from './pages/AdminVerificationDetailPage';
import { AdminOfficeVerificationDetailPage } from './pages/AdminOfficeVerificationDetailPage';
import { AdminVerificationsPage } from './pages/AdminVerificationsPage';
import { AdminUsersPage } from './pages/AdminUsersPage';
import { AdminDashboardPage } from './pages/AdminDashboardPage';
import { AdminProfilePage, AdminSecurityPage } from './pages/AdminAccountPages';
import { AdminAnalyticsPage } from './pages/AdminAnalyticsPage';
import { ClientLayout } from './layouts/ClientLayout';
import { OfficeEngineerLayout } from './layouts/OfficeEngineerLayout';
import { IndependentEngineerLayout } from './layouts/IndependentEngineerLayout';
import { IndependentEngineerRoute } from './components/common/IndependentEngineerRoute';
import {
  IndependentDashboard,
} from './pages/IndependentEngineerPages';
import { IndependentEngineerAnalyticsPage } from './pages/IndependentEngineerAnalyticsPage';
import { IndependentEngineerRatingsPage } from './pages/IndependentEngineerRatingsPage';
import { IndependentEngineerSecurityPage } from './pages/IndependentEngineerSecurityPage';
import { IndependentEngineerFinancialPage } from './pages/IndependentEngineerFinancialPage';
import { IndependentEngineerInvoiceCreatePage } from './pages/IndependentEngineerInvoiceCreatePage';
import { IndependentEngineerInvoiceDetailPage } from './pages/IndependentEngineerInvoiceDetailPage';
import { IndependentEngineerPortfolioCreatePage, IndependentEngineerPortfolioDetailPage, IndependentEngineerPortfolioEditPage, IndependentEngineerPortfolioPage } from './pages/IndependentEngineerPortfolioPages';
import { IndependentEngineerContractDetailPage, IndependentEngineerContractsPage } from './pages/IndependentEngineerContractsPages';
import { IndependentEngineerNotificationsPage } from './pages/IndependentEngineerNotificationsPage';
import { IndependentEngineerProfilePage } from './pages/IndependentEngineerProfilePage';
import {
  IndependentEngineerProjectRequestDetailPage,
  IndependentEngineerProjectRequestsPage,
} from './pages/IndependentEngineerProjectRequestsPage';
import {
  IndependentEngineerProposalDetailPage,
  IndependentEngineerProposalsPage,
} from './pages/IndependentEngineerProposalsPage';
import {
  IndependentEngineerProjectDetailPage,
  IndependentEngineerProjectsPage,
} from './pages/IndependentEngineerProjectsPage';
import {
  IndependentEngineerClientDetailPage,
  IndependentEngineerClientsPage,
} from './pages/IndependentEngineerClientsPage';
import { IndependentEngineerCalendarPage } from './pages/IndependentEngineerCalendarPage';
import { IndependentEngineerMessagesPage } from './pages/IndependentEngineerMessagesPage';
import { IndependentEngineerDocumentsPage } from './pages/IndependentEngineerDocumentsPage';
import { IndependentEngineerSettingsPage } from './pages/IndependentEngineerSettingsPage';
import { IndependentEngineerVerificationPage } from './pages/IndependentEngineerVerificationPage';
import { OfficeEngineerDashboardPage, OfficeEngineerDocumentPage, OfficeEngineerDocumentsPage, OfficeEngineerNotificationsPage, OfficeEngineerProjectPage, OfficeEngineerProjectsPage, OfficeEngineerTaskPage, OfficeEngineerTasksPage } from './pages/OfficeEngineerCorePages';
import { OfficeEngineerCalendarPage, OfficeEngineerMessagesPage, OfficeEngineerProfilePage, OfficeEngineerSecurityPage, OfficeEngineerSettingsPage } from './pages/OfficeEngineerPersonalPages';
import {
  AboutPage,
  EngineersPage,
  EngineerInvitationSetupPage,
  ExecutionServicesPage,
  ForgotPasswordPage,
  HomePage,
  LoginPage,
  NotFoundPage,
  OfficesPage,
  ProjectsPage,
  RegisterPage,
  ServicesPage,
} from './pages';
import { OfficeDashboardPage } from './pages/OfficeDashboardPage';
import { OfficeVerificationPage } from './pages/OfficeVerificationPage';
import {
  OfficeClientsPage,
  OfficeEngineersPage,
  OfficeFinancialPage,
  OfficeProfilePage,
  OfficeProjectsPage,
  OfficeRequestsPage,
} from './pages/OfficeWorkspacePages';
import { OfficeProjectDetailPage } from './pages/OfficeProjectsPage';
import { OfficeProjectRequestDetailPage } from './pages/OfficeProjectRequestsPage';
import { OfficeProposalEditorPage } from './pages/OfficeProposalEditorPage';
import { OfficeMessagesPage } from './pages/OfficeMessagesPage';
import { OfficeNotificationsPage } from './pages/OfficeNotificationsPage';
import { OfficeClientDetailPage } from './pages/OfficeClientsPage';
import {
  OfficeAnalyticsPage,
  OfficeCalendarPage,
  OfficeDocumentsPage,
  OfficeSecurityPage,
  OfficeSettingsPage,
  OfficeTeamRolesPage,
} from './pages/OfficeAdvancedPages';
import {
  ClientContractsPage,
  ClientFinancialPage,
  ClientMarketplacePage,
  ClientProfilePage,
  ClientProjectsPage,
  ClientRequestsPage,
  ClientSettingsPage,
  ClientSupportPage,
} from './pages/ClientWorkspacePages';
import { ClientDashboardPage } from './pages/client/ClientDashboardPage';
import { ClientMessagesPage } from './pages/client/ClientMessagesPage';
import { ClientProjectRequestCreatePage } from './pages/client/ClientProjectRequestCreatePage';
import { ClientProposalDetailPage, ClientProposalsWorkspacePage } from './pages/client/ClientProposalsWorkspacePage';
import { ClientDocumentDetailPage, ClientDocumentsPage } from './pages/client/ClientDocumentsPage';
import { ClientNotificationsPage } from './pages/client/ClientNotificationsPage';
import { ClientSecurityPage } from './pages/client/ClientSecurityPage';
import { ClientProjectDetailPage, ClientProjectEditorPage } from './pages/client/ClientProjectDetailPage';
import { ClientSupportDetailPage } from './pages/client/ClientSupportDetailPage';
import { ClientContractDetailPage } from './pages/client/ClientContractDetailPage';
import { ClientProjectRequestDetailPage } from './pages/client/ClientProjectRequestDetailPage';
import { ClientEngineerDetailPage, ClientOfficeDetailPage } from './pages/client/ClientMarketplaceDetailPages';
import { ROUTES } from './constants/routes';
import { PublicMarketplaceProfile } from './pages/PublicMarketplaceProfile';
import { ResetPasswordPage } from './pages/ResetPasswordPage';
import { AdminSupportDetailPage, AdminSupportListPage } from './pages/AdminSupportPages';

const App = () => {
  return (
    <Routes>
      <Route element={<PublicLayout />}>
        <Route path={ROUTES.home} element={<HomePage />} />
        <Route path={ROUTES.about} element={<AboutPage />} />
        <Route path={ROUTES.services} element={<ServicesPage />} />
        <Route path={ROUTES.offices} element={<OfficesPage />} />
        <Route path={ROUTES.engineers} element={<EngineersPage />} />
        <Route path="/independent-engineers/:id" element={<PublicMarketplaceProfile type="engineers" />} />
        <Route path="/engineering-offices/:id" element={<PublicMarketplaceProfile type="offices" />} />
        <Route path={ROUTES.projects} element={<ProjectsPage />} />
        <Route path={ROUTES.execution} element={<ExecutionServicesPage />} />
      </Route>

      <Route path="/engineer-invitations/received/:invitationId" element={<EngineerInvitationSetupPage />} />
      <Route
        path={ROUTES.engineerInvitationSetup}
        element={<EngineerInvitationSetupPage />}
      />

      <Route element={<AuthLayout />}>
        <Route path={ROUTES.login} element={<LoginPage />} />
        <Route path={ROUTES.register} element={<RegisterPage />} />
        <Route path={ROUTES.forgotPassword} element={<ForgotPasswordPage />} />
        <Route path={ROUTES.resetPassword} element={<ResetPasswordPage />} />
      </Route>

      <Route element={<AdminRoute />}>
        <Route element={<AdminLayout />}>
          <Route path="/admin/dashboard" element={<AdminDashboardPage />} />
          <Route path="/admin/verifications" element={<AdminVerificationsPage />} />
          <Route path="/admin/users" element={<AdminUsersPage />} />
          <Route path="/admin/support" element={<AdminSupportListPage />} />
          <Route path="/admin/support/:ticketId" element={<AdminSupportDetailPage />} />
          <Route path="/admin/analytics" element={<AdminAnalyticsPage />} />
          <Route path="/admin/verifications/offices/:id" element={<AdminOfficeVerificationDetailPage />} />
          <Route path="/admin/verifications/:id" element={<AdminVerificationDetailPage />} />
          <Route path="/admin/profile" element={<AdminProfilePage />} />
          <Route path="/admin/security" element={<AdminSecurityPage />} />
        </Route>
      </Route>

      <Route element={<OfficeRoute />}>
        <Route element={<OfficeLayout />}>
          <Route
            path={ROUTES.officeDashboard}
            element={<OfficeDashboardPage />}
          />
          <Route path={ROUTES.officeProfile} element={<OfficeProfilePage />} />
          <Route path={ROUTES.officeVerification} element={<OfficeVerificationPage />} />
          <Route
            path={ROUTES.officeEngineers}
            element={<OfficeEngineersPage />}
          />
          <Route
            path={ROUTES.officeProjects}
            element={<OfficeProjectsPage />}
          />
          <Route
            path="/office/projects/:projectId"
            element={<OfficeProjectDetailPage />}
          />
          <Route
            path={ROUTES.officeRequests}
            element={<OfficeRequestsPage />}
          />
          <Route
            path="/office/project-requests/:requestId"
            element={<OfficeProjectRequestDetailPage />}
          />
          <Route path={ROUTES.officeClients} element={<OfficeClientsPage />} />
          <Route
            path="/office/clients/:clientId"
            element={<OfficeClientDetailPage />}
          />
          <Route
            path={ROUTES.officeFinancial}
            element={<OfficeFinancialPage />}
          />
          <Route
            path={ROUTES.officeCalendar}
            element={<OfficeCalendarPage />}
          />
          <Route
            path={ROUTES.officeMessages}
            element={<OfficeMessagesPage />}
          />
          <Route
            path={ROUTES.officeNotifications}
            element={<OfficeNotificationsPage />}
          />
          <Route
            path={ROUTES.officeDocuments}
            element={<OfficeDocumentsPage />}
          />
          <Route
            path={ROUTES.officeAnalytics}
            element={<OfficeAnalyticsPage />}
          />
          <Route
            path={ROUTES.officeTeamRoles}
            element={<OfficeTeamRolesPage />}
          />
          <Route
            path={ROUTES.officeSecurity}
            element={<OfficeSecurityPage />}
          />
          <Route
            path={ROUTES.officeSettings}
            element={<OfficeSettingsPage />}
          />
          <Route
            path="/office/project-requests/:id/proposal"
            element={<OfficeProposalEditorPage />}
          />
        </Route>
      </Route>

      <Route element={<ClientRoute />}>
        <Route element={<ClientLayout />}>
          <Route
            path={ROUTES.clientDashboard}
            element={<ClientDashboardPage />}
          />
          <Route
            path={ROUTES.clientProjects}
            element={<ClientProjectsPage />}
          />
          <Route
            path="/client/projects/create"
            element={<Navigate to="/client/project-requests/create" replace />}
          />
          <Route
            path="/client/projects/:projectId"
            element={<ClientProjectDetailPage />}
          />
          <Route
            path="/client/projects/:projectId/edit"
            element={<ClientProjectEditorPage mode="edit" />}
          />
          <Route
            path={ROUTES.clientRequests}
            element={<ClientRequestsPage />}
          />
          <Route
            path="/client/project-requests/create"
            element={<ClientProjectRequestCreatePage />}
          />
          <Route
            path="/client/project-requests/:id"
            element={<ClientProjectRequestDetailPage />}
          />
          <Route
            path={ROUTES.clientOffices}
            element={<ClientMarketplacePage />}
          />
          <Route
            path="/client/find-offices/:id"
            element={<ClientOfficeDetailPage />}
          />
          <Route
            path={ROUTES.clientEngineers}
            element={<ClientMarketplacePage engineers />}
          />
          <Route
            path="/client/find-engineers/:id"
            element={<ClientEngineerDetailPage />}
          />
          <Route
            path="/client/proposals"
            element={<ClientProposalsWorkspacePage />}
          />
          <Route
            path="/client/proposals/:proposalId"
            element={<ClientProposalDetailPage />}
          />
          <Route path="/client/messages" element={<ClientMessagesPage />} />
          <Route
            path="/client/messages/:conversationId"
            element={<ClientMessagesPage />}
          />
          <Route
            path="/client/documents"
            element={<ClientDocumentsPage />}
          />
          <Route
            path="/client/documents/:documentId"
            element={<ClientDocumentDetailPage />}
          />
          <Route
            path={ROUTES.clientContracts}
            element={<ClientContractsPage />}
          />
          <Route
            path="/client/contracts/:contractId"
            element={<ClientContractDetailPage />}
          />
          <Route
            path={ROUTES.clientFinancial}
            element={<ClientFinancialPage />}
          />
          <Route path={ROUTES.clientSupport} element={<ClientSupportPage />} />
          <Route
            path="/client/support/create"
            element={<ClientSupportPage />}
          />
          <Route
            path="/client/support/:ticketId"
            element={<ClientSupportDetailPage />}
          />
          <Route
            path="/client/notifications"
            element={<ClientNotificationsPage />}
          />
          <Route path="/client/profile" element={<ClientProfilePage />} />
          <Route
            path={ROUTES.clientSettings}
            element={<ClientSettingsPage />}
          />
          <Route
            path="/client/security"
            element={<ClientSecurityPage />}
          />
        </Route>
      </Route>

      <Route element={<OfficeEngineerRoute />}>
        <Route element={<OfficeEngineerLayout />}>
          <Route
            path="/engineer/office/dashboard"
            element={<OfficeEngineerDashboardPage />}
          />
          <Route
            path="/engineer/office/projects"
            element={<OfficeEngineerProjectsPage />}
          />
          <Route
            path="/engineer/office/projects/:id"
            element={<OfficeEngineerProjectPage />}
          />
          <Route
            path="/engineer/office/tasks"
            element={<OfficeEngineerTasksPage />}
          />
          <Route
            path="/engineer/office/tasks/:id"
            element={<OfficeEngineerTaskPage />}
          />
          <Route
            path="/engineer/office/calendar"
            element={<OfficeEngineerCalendarPage />}
          />
          <Route
            path="/engineer/office/messages"
            element={<OfficeEngineerMessagesPage />}
          />
          <Route
            path="/engineer/office/messages/:conversationId"
            element={<OfficeEngineerMessagesPage />}
          />
          <Route
            path="/engineer/office/documents"
            element={<OfficeEngineerDocumentsPage />}
          />
          <Route
            path="/engineer/office/documents/:id"
            element={<OfficeEngineerDocumentPage />}
          />
          <Route
            path="/engineer/office/notifications"
            element={<OfficeEngineerNotificationsPage />}
          />
          <Route
            path="/engineer/office/profile"
            element={<OfficeEngineerProfilePage />}
          />
          <Route
            path="/engineer/office/security"
            element={<OfficeEngineerSecurityPage />}
          />
          <Route
            path="/engineer/office/settings"
            element={<OfficeEngineerSettingsPage />}
          />
        </Route>
      </Route>
      <Route element={<IndependentEngineerRoute />}>
        <Route element={<IndependentEngineerLayout />}>
          <Route
            path="/engineer/independent/dashboard"
            element={<IndependentDashboard />}
          />
          <Route
            path="/engineer/independent/profile"
            element={<IndependentEngineerProfilePage />}
          />
          <Route
            path="/engineer/independent/verification"
            element={<IndependentEngineerVerificationPage />}
          />
          <Route
            path="/engineer/independent/portfolio"
            element={<IndependentEngineerPortfolioPage />}
          />
          <Route
            path="/engineer/independent/portfolio/create"
            element={<IndependentEngineerPortfolioCreatePage />}
          />
          <Route path="/engineer/independent/portfolio/:id" element={<IndependentEngineerPortfolioDetailPage />} />
          <Route
            path="/engineer/independent/portfolio/:id/edit"
            element={<IndependentEngineerPortfolioEditPage />}
          />
          <Route path="/engineer/independent/contracts" element={<IndependentEngineerContractsPage />} />
          <Route path="/engineer/independent/contracts/:contractId" element={<IndependentEngineerContractDetailPage />} />
          <Route path="/engineer/independent/notifications" element={<IndependentEngineerNotificationsPage />} />
          <Route
            path="/engineer/independent/requests"
            element={<IndependentEngineerProjectRequestsPage />}
          />
          <Route
            path="/engineer/independent/requests/:requestId"
            element={<IndependentEngineerProjectRequestDetailPage />}
          />
          <Route
            path="/engineer/independent/proposals"
            element={<IndependentEngineerProposalsPage />}
          />
          <Route
            path="/engineer/independent/proposals/:proposalId"
            element={<IndependentEngineerProposalDetailPage />}
          />
          <Route
            path="/engineer/independent/projects"
            element={<IndependentEngineerProjectsPage />}
          />
          <Route
            path="/engineer/independent/projects/:projectId"
            element={<IndependentEngineerProjectDetailPage />}
          />
          <Route
            path="/engineer/independent/clients"
            element={<IndependentEngineerClientsPage />}
          />
          <Route
            path="/engineer/independent/clients/:clientId"
            element={<IndependentEngineerClientDetailPage />}
          />
          <Route
            path="/engineer/independent/calendar"
            element={<IndependentEngineerCalendarPage />}
          />
          <Route
            path="/engineer/independent/messages"
            element={<IndependentEngineerMessagesPage />}
          />
          <Route
            path="/engineer/independent/messages/:conversationId"
            element={<IndependentEngineerMessagesPage />}
          />
          <Route
            path="/engineer/independent/documents"
            element={<IndependentEngineerDocumentsPage />}
          />
          <Route
            path="/engineer/independent/financial"
            element={<IndependentEngineerFinancialPage />}
          />
          <Route
            path="/engineer/independent/financial/invoices/create"
            element={<IndependentEngineerInvoiceCreatePage />}
          />
          <Route
            path="/engineer/independent/financial/invoices/:id"
            element={<IndependentEngineerInvoiceDetailPage />}
          />
          <Route
            path="/engineer/independent/analytics"
            element={<IndependentEngineerAnalyticsPage />}
          />
          <Route
            path="/engineer/independent/ratings"
            element={<IndependentEngineerRatingsPage />}
          />
          <Route
            path="/engineer/independent/reviews"
            element={<Navigate replace to="/engineer/independent/ratings" />}
          />
          <Route
            path="/engineer/independent/security"
            element={<IndependentEngineerSecurityPage />}
          />
          <Route
            path="/engineer/independent/settings"
            element={<IndependentEngineerSettingsPage />}
          />
        </Route>
      </Route>

      <Route path="/" element={<Navigate to={ROUTES.home} replace />} />
      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  );
};

export default App;
