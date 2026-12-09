import request from 'supertest';

jest.mock('@/routes/v1/services/collection-service', () => ({
  getCollectionByKey: jest.fn(),
  getCollectionItemsByCollectionId: jest.fn(),
  createCollection: jest.fn(),
}));

import { expressApp } from './app';
import * as collectionService from '@/routes/v1/services/collection-service';

const mockedCollectionService = jest.mocked(collectionService);

describe('Common endpoints', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('health check', async () => {
    const res = await request(expressApp).get('/health').send();
    expect(res.headers['content-type']).toMatch(/json/);
    expect(res.body).toHaveProperty('app');
  });

  it('non-existent endpoint', async () => {
    const res = await request(expressApp).get('/test-not-found-route').send();
    expect(res.statusCode).toEqual(404);
    expect(res.headers['content-type']).toMatch(/json/);
  });
});

describe('Async error handling', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('returns 404 when GET /v1/data/:id does not find a collection', async () => {
    mockedCollectionService.getCollectionByKey.mockResolvedValueOnce(undefined);

    const res = await request(expressApp).get('/v1/data/unknown-key').send();

    expect(res.statusCode).toEqual(404);
    expect(res.body.errors).toContain('Collection unknown-key not found');
  });

  it('returns 404 when GET /v1/manage/collections/:id does not find a collection', async () => {
    mockedCollectionService.getCollectionByKey.mockResolvedValueOnce(undefined);

    const res = await request(expressApp)
      .get('/v1/manage/collections/unknown-key')
      .send();

    expect(res.statusCode).toEqual(404);
    expect(res.body.errors).toContain('Collection unknown-key not found');
  });

  it('returns 400 when POST /v1/manage/collections is missing required fields', async () => {
    const res = await request(expressApp)
      .post('/v1/manage/collections')
      .send({});

    expect(res.statusCode).toEqual(400);
    expect(res.body.errors).toContain('Required fields missing');
  });

  it('returns 200 with transformed items for GET /v1/data/:id', async () => {
    mockedCollectionService.getCollectionByKey.mockResolvedValueOnce({
      id: 1,
      name: 'Car Brands',
      key: 'car-brands',
    });
    mockedCollectionService.getCollectionItemsByCollectionId.mockResolvedValueOnce(
      [
        {
          id: 1,
          collection_id: 1,
          json_data: { brandName: 'Toyota', country: 'Japan' },
        },
      ]
    );

    const res = await request(expressApp).get('/v1/data/car-brands').send();

    expect(res.statusCode).toEqual(200);
    expect(res.body).toEqual({
      id: 1,
      name: 'Car Brands',
      key: 'car-brands',
      items: [{ brandName: 'Toyota', country: 'Japan' }],
    });
  });
});

describe('Database & internal error mapping', () => {
  const originalNodeEnv = process.env.NODE_ENV;

  beforeEach(() => {
    jest.clearAllMocks();
  });

  afterEach(() => {
    process.env.NODE_ENV = originalNodeEnv;
  });

  it('maps Postgres unique violation (23505) to 409 Conflict', async () => {
    const pgError = Object.assign(new Error('duplicate key value'), {
      code: '23505',
    });
    mockedCollectionService.createCollection.mockRejectedValueOnce(pgError);

    const res = await request(expressApp)
      .post('/v1/manage/collections')
      .send({ name: 'Car Brands', path: 'car-brands' });

    expect(res.statusCode).toEqual(409);
    expect(res.body.code).toEqual(409);
    expect(res.body.errors).toContain('Resource already exists');
  });

  it('maps Postgres invalid input syntax (22P02) to 400 Bad Request', async () => {
    const pgError = Object.assign(new Error('invalid input syntax'), {
      code: '22P02',
    });
    mockedCollectionService.getCollectionByKey.mockRejectedValueOnce(pgError);

    const res = await request(expressApp).get('/v1/data/bad-input').send();

    expect(res.statusCode).toEqual(400);
    expect(res.body.errors).toContain('Invalid input syntax');
  });

  it('hides raw internal error messages on 500 in production', async () => {
    process.env.NODE_ENV = 'production';
    mockedCollectionService.getCollectionByKey.mockRejectedValueOnce(
      new Error('sensitive db connection string')
    );

    const res = await request(expressApp).get('/v1/data/car-brands').send();

    expect(res.statusCode).toEqual(500);
    expect(res.body.message).toEqual('Internal server error');
  });
});
