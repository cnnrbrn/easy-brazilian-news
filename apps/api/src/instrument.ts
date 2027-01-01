import * as Sentry from '@sentry/nestjs';

import { withoutEmails } from './common/without-emails';
import { withoutQueryValues } from './common/without-query-values';

// Without SENTRY_DSN nothing is sent, so Sentry is off locally.
Sentry.init({
  dsn: process.env.SENTRY_DSN,
  environment: process.env.NODE_ENV,
  // Nothing about the reader. `satisfies` fails the build if an update adds a new kind of data.
  dataCollection: {
    userInfo: false,
    cookies: false,
    httpHeaders: { request: false, response: false },
    httpBodies: [],
    urlQueryParams: false,
    graphQL: { document: false, variables: false },
    genAI: { inputs: false, outputs: false },
    mcp: { inputs: false, outputs: false },
    databaseQueryData: false,
    queues: false,
    hostName: false,
    stackFrameVariables: false,
    frameContextLines: 5,
  } satisfies Sentry.ExhaustiveDataCollection,
  // Breadcrumbs include console output, where Better Auth can log a reader's email address.
  maxBreadcrumbs: 0,
  beforeSend(event) {
    for (const exception of event.exception?.values ?? []) {
      if (exception.value) exception.value = withoutEmails(withoutQueryValues(exception.value));
    }
    return event;
  },
});
