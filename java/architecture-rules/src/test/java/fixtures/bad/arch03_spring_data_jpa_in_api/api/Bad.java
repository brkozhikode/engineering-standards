package fixtures.bad.arch03_spring_data_jpa_in_api.api;

import org.springframework.data.jpa.repository.JpaRepository;

interface Bad extends JpaRepository<String, String> {}
