import { createLogger, format, transports } from 'winston';

import config from '../config';

const logger = createLogger({
  format: format.json(),
  silent: ['test'].includes(config.env),
  transports: [
    new transports.Console({
      level: config.logLevel,
      format: format.combine(
        format.timestamp({ format: 'YYYY-MM-DD HH:mm:ss' }),
        format.colorize(),
        format.simple()
      ),
      handleExceptions: true,
    }),
  ],
});

export default logger;
