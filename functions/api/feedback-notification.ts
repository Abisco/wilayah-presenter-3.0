import {
  handleFeedbackNotification,
  type FeedbackNotificationEnv,
} from '../_shared/feedback-notification'
import type { PagesFunction } from '../_shared/background-assets'

export const onRequestOptions: PagesFunction<FeedbackNotificationEnv> = () =>
  new Response(null, { status: 204 })

export const onRequestPost: PagesFunction<FeedbackNotificationEnv> = ({
  env,
  request,
}) => handleFeedbackNotification(request, env)
