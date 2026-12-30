/** اسکیمای تشخیص نیت — پورت از PHP */
export const INTENT_SCHEMA = {
  type: 'object',
  properties: {
    intent: { type: 'string', enum: ['plan', 'recommend', 'question'] },
    subject: { type: 'string' },
    destination: { type: 'string' },
    country: { type: 'string' },
    days: { type: 'integer' },
    travelers: { type: 'integer' },
    budget_level: { type: 'string', enum: ['economy', 'medium', 'luxury'] },
    interests: { type: 'array', items: { type: 'string' } },
    start_date: { type: 'string' },
    question: { type: 'string' },
    kinds: { type: 'array', items: { type: 'string', enum: ['hotel', 'destination', 'restaurant', 'hospital', 'airport'] } },
  },
  required: ['intent'],
};

export const ANSWER_SCHEMA = {
  type: 'object',
  properties: { text: { type: 'string' }, suggestions: { type: 'array', items: { type: 'string' } } },
  required: ['text'],
};

export const DESCRIPTION_SCHEMA = {
  type: 'object',
  properties: { description: { type: 'string' } },
  required: ['description'],
};

export const REAL_WORLD_SCHEMA = {
  type: 'object',
  properties: {
    items: {
      type: 'array',
      items: {
        type: 'object',
        properties: { name: { type: 'string' }, area: { type: 'string' }, reason: { type: 'string' } },
        required: ['name'],
      },
    },
  },
  required: ['items'],
};

/** اسکیمای برنامه سفر — دقیقاً مطابق get_response_schema() پلاگین و تایپ فرانت */
export const PLAN_SCHEMA = {
  type: 'object',
  properties: {
    title: { type: 'string' },
    summary: { type: 'string' },
    total_budget_min: { type: 'number' },
    total_budget_max: { type: 'number' },
    currency: { type: 'string' },
    tips: { type: 'array', items: { type: 'string' } },
    days: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          day_number: { type: 'integer' },
          title: { type: 'string' },
          theme: { type: 'string' },
          activities: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                time: { type: 'string' },
                title: { type: 'string' },
                description: { type: 'string' },
                type: { type: 'string', enum: ['visit', 'food', 'hotel', 'transport', 'activity', 'shopping', 'rest'] },
                slug: { type: 'string' },
                entity_type: { type: 'string', enum: ['hotel', 'restaurant', 'destination', 'tour', 'custom'] },
                icon: { type: 'string' },
              },
              required: ['time', 'title', 'description', 'type'],
            },
          },
          budget_min: { type: 'number' },
          budget_max: { type: 'number' },
          tip_of_day: { type: 'string' },
        },
        required: ['day_number', 'title', 'theme', 'activities', 'budget_min', 'budget_max'],
      },
    },
    recommended_hotel: {
      type: 'object',
      properties: { title: { type: 'string' }, slug: { type: 'string' }, reason: { type: 'string' } },
      required: ['title', 'reason'],
    },
  },
  required: ['title', 'summary', 'days', 'tips'],
};
