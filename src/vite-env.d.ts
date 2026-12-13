/// <reference types="vite/client" />

interface ImportMetaEnv {
	readonly VITE_SERVER_HEAD: string;
	/** "true" shows the Jobs tab. */
	readonly VITE_SHOW_JOBS?: string;
}
