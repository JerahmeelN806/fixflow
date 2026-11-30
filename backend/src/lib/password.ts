import { argon2id, hash, verify, type HashOptions } from "argon2";

const passwordOptions: HashOptions = {
  type: argon2id,
  memoryCost: 19456,
  timeCost: 2,
  parallelism: 1,
};

export const hashPassword = (plain: string) => hash(plain, passwordOptions);

export const verifyPassword = async (hash: string, plain: string): Promise<boolean> => {
  try {
    return await verify(hash, plain);
  } catch {
    return false;
  }
};
