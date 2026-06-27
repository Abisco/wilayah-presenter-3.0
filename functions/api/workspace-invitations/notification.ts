import type { PagesFunction } from '../../_shared/background-assets'
import {
  handleWorkspaceInvitationNotification,
  type WorkspaceInvitationNotificationEnv,
} from '../../_shared/workspace-invitation-notification'

export const onRequestOptions: PagesFunction<WorkspaceInvitationNotificationEnv> = () =>
  new Response(null, { status: 204 })

export const onRequestPost: PagesFunction<WorkspaceInvitationNotificationEnv> = ({
  env,
  request,
}) => handleWorkspaceInvitationNotification(request, env)
