import { en } from '../i18n/en';
export function FeedbackLink({ plugin }: { plugin?: string }) { return <a className="feedback" href={en.feedbackUrl(plugin)}>{plugin ? en.pluginFeedback : en.feedback}</a>; }
