import mongoose from 'mongoose';

/** La base du back-office. Il n'ouvre jamais celle de Kibôtos. */
export class Database {
  constructor(private readonly url: string, private readonly name: string) {}

  async connect(): Promise<void> {
    mongoose.set('strictQuery', true);
    await mongoose.connect(this.url, { dbName: this.name, serverSelectionTimeoutMS: 8000, maxPoolSize: 10, autoIndex: false });
    await Promise.all(Object.values(mongoose.models).map((m) => m.createIndexes()));
  }

  async isReady(): Promise<boolean> {
    try {
      await mongoose.connection.db?.command({ ping: 1 });
      return mongoose.connection.readyState === 1;
    } catch {
      return false;
    }
  }

  async close(): Promise<void> {
    await mongoose.disconnect();
  }
}
