package com.salle.backend_salle_sport;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.scheduling.annotation.EnableScheduling;

@SpringBootApplication
@EnableScheduling
public class BackendSalleSportApplication {

	public static void main(String[] args) {
		// Force IPv4 : Java préfère IPv6 par défaut, ce qui cause des timeouts
		// sur les réseaux (université) qui ne routent qu'en IPv4.
		System.setProperty("java.net.preferIPv4Stack", "true");
		System.setProperty("java.net.useSystemProxies", "true");
		SpringApplication.run(BackendSalleSportApplication.class, args);
	}

}
