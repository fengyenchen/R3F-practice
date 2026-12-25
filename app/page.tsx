import Image from 'next/image';
import Link from 'next/link';

export default function Home() {
  // 每個頁面的預覽圖放在 public/preview_頁面名稱.webp
  const modelsPage = [
    'crownCorkPage',
    'screenPage',
    'figurinesPage',
  ];

  return (
    <div className="min-h-screen w-full bg-background text-foreground flex flex-wrap justify-start items-start content-start gap-4 p-4">
      {modelsPage.map((model) => (
        <Link 
          key={model} 
          href={`/${model}`} 
          className="group w-full sm:w-72 border rounded overflow-hidden"
        >
          <div className="overflow-hidden">
            <Image
              src={`/preview_${model}.webp`}
              alt=""
              width={640}
              height={480}
              sizes="(min-width: 640px) 288px, 100vw"
              loading="eager"
              className="w-full h-auto transition-transform duration-300 group-hover:scale-105"
            />
          </div>
          <div className="flex items-center justify-center h-12 border-t">
            {model}
          </div>
        </Link>
      ))}
    </div>
  );
}
