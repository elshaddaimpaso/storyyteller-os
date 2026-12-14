import Image from "next/image";

export default function AuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="relative flex min-h-dvh overflow-hidden bg-[#0f1115] text-foreground">
      <div className="absolute inset-0 lg:w-1/2">
        <Image
          src="https://images.unsplash.com/photo-1616486338812-3dadae4b4ace?q=80&w=1000&auto=format&fit=crop"
          alt=""
          fill
          className="scale-105 object-cover opacity-35 blur-sm lg:scale-100 lg:opacity-60 lg:blur-none"
          priority
        />
      </div>
      <div className="absolute inset-0 bg-[#0f1115]/65 lg:hidden" />

      {/* Left side - Image & Branding */}
      <div className="relative z-10 hidden w-1/2 flex-col justify-between overflow-hidden p-12 lg:flex">
        {/* Gradient overlay for text readability */}
        <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/40 to-black/20" />
        
        <div className="relative z-10">
          <h1 className="text-3xl font-semibold tracking-tight text-white">
            STORY OS
          </h1>
          <p className="mt-2 text-sm font-medium tracking-[0.14em] text-white/60 uppercase">
            Think. Learn. Build. Live.
          </p>
        </div>

        <div className="relative z-10 max-w-md">
          <h2 className="text-2xl font-medium leading-snug text-white">
            Your life, organized around what matters.
          </h2>
          <p className="mt-4 text-sm leading-relaxed text-white/60">
            A private, interconnected environment for your studies, projects, and personal growth. 
            Built to help you execute.
          </p>
        </div>
      </div>

      {/* Right side - Form */}
      <div className="relative z-10 flex w-full flex-col justify-center px-6 py-12 lg:w-1/2 lg:px-20 xl:px-32">
        <div className="mx-auto w-full max-w-sm">
          <h1 className="mb-8 text-center text-2xl font-semibold tracking-tight text-white">
            STORY OS
          </h1>
          {children}
        </div>
      </div>
    </div>
  );
}