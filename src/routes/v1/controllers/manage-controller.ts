import { Request, Response } from 'express';
import { BadRequest, ResourceNotfound } from '@/utils/custom-errors';
import { asyncHandler } from '@/utils/async-handler';
import {
  createCollection,
  getCollectionByKey,
} from '../services/collection-service';

export const getAllCollections = (req: Request, res: Response) => {
  return res.send({
    total: 0,
    data: [],
  });
};

export const getAllCollectionById = asyncHandler(
  async (req: Request, res: Response) => {
    const id = req.params.id;
    if (!id) {
      throw new BadRequest('Collection id is required');
    }
    const collection = await getCollectionByKey(id);
    if (!collection) {
      throw new ResourceNotfound(`Collection ${id} not found`);
    }
    return res.send(collection);
  }
);

export const patchCollection = (req: Request, res: Response) => {
  return res.send({
    total: 0,
    data: [],
  });
};

export const deleteCollection = (req: Request, res: Response) => {
  return res.status(204).send();
};

export const postCollection = asyncHandler(
  async (req: Request, res: Response) => {
    const { name, description } = req.body;
    if (!name) {
      throw new BadRequest('Required fields missing');
    }
    if (typeof name !== 'string') {
      throw new BadRequest('Incorrect data type');
    }
    const path = req.body.path || name.toLowerCase().replace(/\s+/g, '-');

    const result = await createCollection(name, path, description);

    return res.status(201).send({
      status: 'success',
      message: 'Collection created successfully',
      data: result,
    });
  }
);

export default {
  getAllCollections,
  postCollection,
  getAllCollectionById,
  patchCollection,
  deleteCollection,
};
