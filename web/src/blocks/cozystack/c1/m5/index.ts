// Module 5 «Кэш и очереди» of the course «Cozystack для команд приложений»
// (design: ~/projects/damn-academy/cozystack/C1-DESIGN.ru.md): Redis as a
// cache, Kafka topics, RabbitMQ task queues, the labs c1.redis-cache,
// c1.kafka-events and c1.rabbitmq-jobs, and the module test. The module has
// no live diagram in the design.

import { bi } from '../../../../core/i18n';
import type { CourseModule, ExplainerReg, Lesson, QuizItem } from '../../../../core/types';
import { REDIS_QUIZ, redisCache } from './l1-redis';
import { KAFKA_QUIZ, kafkaTopics } from './l3-kafka';
import { RABBIT_QUIZ, rabbitmqJobs } from './l5-rabbitmq';
import { labKafka, labRabbitmq, labRedis } from './labs';
import { M5_FINAL_QUIZ, m5Final } from './final';

export { M5_CONCEPTS } from './concepts';

export const M5_LESSONS: Lesson[] = [redisCache, labRedis, kafkaTopics, labKafka, rabbitmqJobs, labRabbitmq, m5Final];
export const M5_QUIZ: QuizItem[] = [...REDIS_QUIZ, ...KAFKA_QUIZ, ...RABBIT_QUIZ, ...M5_FINAL_QUIZ];
export const M5_EXPLAINERS: ExplainerReg[] = [];
export const M5_MODULE: CourseModule = {
  title: bi('Модуль 5. Кэш и очереди', 'Module 5. Cache and queues'),
  lessons: M5_LESSONS.map((l) => l.id),
};
