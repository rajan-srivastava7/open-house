import { QrCode, Globe, Mail } from "lucide-react"

export function FeaturesSection() {
  const features = [
    {
      icon: QrCode,
      title: "Fast QR Code Sign-ins",
      description: "QR code or shortening page for super-duper. Capture visitor information seamlessly",
    },
    {
      icon: Globe,
      title: "Instant Property Pages",
      description: "Beautiful landing pages that impress sellers and showcase properties professionally",
    },
    {
      icon: Mail,
      title: "Automatic Follow-Ups",
      description: "Automatic tasks - emails to every lead. Never miss an opportunity to connect",
    },
  ]

  return (
    <section id="features" className="py-20 px-4 bg-white">
      <div className="max-w-7xl mx-auto text-center">
        <h2 className="text-4xl md:text-5xl lg:text-6xl font-bold text-gray-900 mb-6">Seamless Sign-Ins, Effortless Follow-Ups</h2>

        <p className="text-lg text-gray-600 mb-16 max-w-2xl mx-auto">
          The all-in-one solution for real estate agents to create impressive open houses and generate more leads.
        </p>

        <div className="grid md:grid-cols-3 gap-8 max-w-7xl mx-auto">
          {features.map((feature, index) => (
            <div key={index} className="text-center border-3 border-gray-300 rounded-3xl shadow-lg shadow-accent-foreground p-6">
              <div className="w-16 h-16 bg-yellow-400 rounded-full flex items-center justify-center mx-auto mb-6">
                <feature.icon className="w-8 h-8 text-gray-900" />
              </div>

              <h3 className="text-xl font-semibold text-gray-900 mb-3">{feature.title}</h3>

              <p className="text-gray-600 leading-relaxed">{feature.description}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}
