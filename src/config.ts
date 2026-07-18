   import fs from "fs";
   import os from "os";
   import path from "path";

   export type Config = {
     dbUrl: string;
     currentUserName?: string; 
   };

   function getConfigFilePath(): string {
     return path.join(os.homedir(), ".gatorconfig.json");
   }

   function writeConfig(cfg: Config): void {
     const rawConfig = {
       db_url: cfg.dbUrl,
       current_user_name: cfg.currentUserName,
     };
     fs.writeFileSync(getConfigFilePath(), JSON.stringify(rawConfig, null, 2));
   }

   function validateConfig(rawConfig: any): Config {
     if (typeof rawConfig.db_url !== "string") {
       throw new Error("Invalid config: db_url is missing or not a string");
     }
     return {
       dbUrl: rawConfig.db_url,
       currentUserName: rawConfig.current_user_name,
     };
   }

   export function readConfig(): Config {
     const filePath = getConfigFilePath();
     const fileContent = fs.readFileSync(filePath, "utf-8");
     const parsed = JSON.parse(fileContent);
     return validateConfig(parsed);
   }

   export function setUser(username: string): void {
     const currentConfig = readConfig();
     currentConfig.currentUserName = username;
     writeConfig(currentConfig);
   }