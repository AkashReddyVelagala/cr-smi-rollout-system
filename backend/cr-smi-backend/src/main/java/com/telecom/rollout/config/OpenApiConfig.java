package com.telecom.rollout.config;

import io.swagger.v3.oas.models.OpenAPI;
import io.swagger.v3.oas.models.info.Contact;
import io.swagger.v3.oas.models.info.Info;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

@Configuration
public class OpenApiConfig {

    @Bean
    public OpenAPI rolloutSystemOpenAPI() {
        return new OpenAPI()
                .info(new Info()
                        .title("CR & SMI Rollout Management System API")
                        .description("REST APIs for Cisco CNDP & SMI Network Rollouts, Topology Management, Bulk Data Import, and Service Request Tracking")
                        .version("v1.0.0")
                        .contact(new Contact()
                                .name("Akash Reddy")));
    }
}
